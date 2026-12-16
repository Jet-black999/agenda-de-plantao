import { describe, expect, it } from "vitest";
import { ajustarDia } from "@/dominio/ajustarDia";
import { diasDoMes } from "@/dominio/datas";
import { gerarEscala } from "@/dominio/gerarEscala";
import { contarLivres, violacoes } from "./regras.js";

// Tarefa 7 do plano (specs/004-pedir-folga/tasks.md, 7.1 a 7.11):
// ajustarDia(escala, data, funcionarioId), com escala =
// { ano, mes, plantoes, funcionarios, folgasAprovadas } (D-09). As folgas
// aprovadas já incluem a nova folga de quem sai.

const ativos = (...ids) => ids.map((id) => ({ id, ativo: true }));
const ocupado = (data, turno, funcionarioId) => ({ data, turno, funcionarioId, status: "OCUPADO", motivo: null });
const jan = (dia) => `2026-01-${String(dia).padStart(2, "0")}`;
const fev = (dia) => `2026-02-${String(dia).padStart(2, "0")}`;

/** Plantões de um funcionário num turno, em vários dias. */
const plantoesDe = (funcionarioId, datas, turno = "TARDE") =>
  datas.map((data) => ocupado(data, turno, funcionarioId));

const intervalo = (de, ate, formato = jan) =>
  Array.from({ length: ate - de + 1 }, (_, i) => formato(de + i));

const vagasDoDia = (plantoes, data) => plantoes.filter((p) => p.data === data);

/** Escala mínima: o funcionário 1 na manhã de `data`, mais os plantões dados. */
function escalaComSaida(data, outrosPlantoes, funcionarios, extras = {}) {
  return {
    ano: Number(data.slice(0, 4)),
    mes: Number(data.slice(5, 7)),
    plantoes: [ocupado(data, "MANHA", 1), ...outrosPlantoes],
    funcionarios,
    folgasAprovadas: [{ funcionarioId: 1, data }],
    ...extras,
  };
}

// Folgas semanais: dias do mês sem plantão que não são folga aprovada.
function rodizioQuebrado(escala) {
  const dias = diasDoMes(escala.ano, escala.mes);
  const quebrados = [];
  for (const { id } of escala.funcionarios) {
    const comPlantao = new Set(escala.plantoes.filter((p) => p.funcionarioId === id).map((p) => p.data));
    const aprovadas = new Set(escala.folgasAprovadas.filter((f) => f.funcionarioId === id).map((f) => f.data));
    const semanais = dias.filter((d) => !comPlantao.has(d) && !aprovadas.has(d));
    const diasDaSemana = new Set(semanais.map((d) => new Date(`${d}T00:00:00Z`).getUTCDay()));
    if (semanais.length >= 2 && diasDaSemana.size < 2) quebrados.push(id);
  }
  return quebrados;
}

describe("ajustarDia", () => {
  it("7.1: quem não tem plantão no dia: a escala volta igual (RN11)", () => {
    const escala = escalaComSaida(jan(10), plantoesDe(2, [jan(11)]), ativos(1, 2));
    escala.folgasAprovadas = [{ funcionarioId: 2, data: jan(12) }];
    expect(ajustarDia(escala, jan(12), 2)).toEqual(escala);
  });

  describe("7.3: exemplo 4.5 da spec, 12 funcionários em janeiro de 2026", () => {
    // Na escala gerada, 20/01 tem manhã 10, 11, 12; tarde 7, 8, 9; noite 4,
    // 5, 6. A "Carla" é o 10. Os livres no dia são o 1, o 2 e o 3: 23
    // plantões cada, 5 dias seguidos antes (15 a 19) e folga no dia 21, então
    // entrando ficam com 6 (limite do ajuste). Empate em tudo: decide o id, e
    // entra o 1. Calculado à mão a partir da escala gerada.
    const funcionarios = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, ativo: true }));
    const { plantoes } = gerarEscala({ ano: 2026, mes: 1, funcionarios, folgasAprovadas: [] });
    const carla = 10;
    const folgasAprovadas = [{ funcionarioId: carla, data: jan(20) }];
    const antes = { ano: 2026, mes: 1, plantoes, funcionarios, folgasAprovadas };
    const depois = ajustarDia(antes, jan(20), carla);

    it("a Carla sai, e o funcionário 1 entra na vaga dela (RN6)", () => {
      expect(vagasDoDia(plantoes, jan(20)).filter((p) => p.turno === "MANHA").map((p) => p.funcionarioId))
        .toEqual([10, 11, 12]);
      expect(vagasDoDia(depois.plantoes, jan(20)).map((p) => [p.turno, p.funcionarioId, p.status])).toEqual([
        ["MANHA", 1, "OCUPADO"], ["MANHA", 11, "OCUPADO"], ["MANHA", 12, "OCUPADO"],
        ["TARDE", 7, "OCUPADO"], ["TARDE", 8, "OCUPADO"], ["TARDE", 9, "OCUPADO"],
        ["NOITE", 4, "OCUPADO"], ["NOITE", 5, "OCUPADO"], ["NOITE", 6, "OCUPADO"],
      ]);
    });

    it("os outros 30 dias ficam idênticos", () => {
      expect(depois.plantoes.filter((p) => p.data !== jan(20)))
        .toEqual(plantoes.filter((p) => p.data !== jan(20)));
    });

    it("ninguém fica fora das regras, nem com 7 dias seguidos (RN1 a RN4, RN7)", () => {
      expect(violacoes(depois.plantoes, { ano: 2026, mes: 1, folgasAprovadas })).toEqual([]);
    });

    it("o rodízio da folga semanal continua valendo para todos (RN5, 7.9)", () => {
      expect(rodizioQuebrado(depois)).toEqual([]);
    });

    it("não muda a escala recebida", () => {
      expect(vagasDoDia(antes.plantoes, jan(20))[0].funcionarioId).toBe(10);
    });
  });

  describe("7.5: limite de 6 dias seguidos, contando antes e depois (4.4, RN4)", () => {
    it("Bruno com plantão de 11 a 15 entra em 10/01 (fica com 6 seguidos)", () => {
      const escala = escalaComSaida(jan(10), plantoesDe(2, intervalo(11, 15)), ativos(1, 2));
      expect(vagasDoDia(ajustarDia(escala, jan(10), 1).plantoes, jan(10))).toEqual([
        ocupado(jan(10), "MANHA", 2),
      ]);
    });

    it("Bruno com plantão de 11 a 16 não entra em 10/01 (ficaria com 7)", () => {
      const escala = escalaComSaida(jan(10), plantoesDe(2, intervalo(11, 16)), ativos(1, 2));
      const [vaga] = vagasDoDia(ajustarDia(escala, jan(10), 1).plantoes, jan(10));
      expect(vaga.status).toBe("LIVRE");
      expect(vaga.funcionarioId).toBeNull();
    });
  });

  describe("7.7: ordem de escolha do substituto (RN6)", () => {
    it("entra quem tem menos plantões no mês", () => {
      // 2 tem 3 plantões (1 a 3); 3 tem 1 (dia 1).
      const escala = escalaComSaida(
        jan(10),
        [...plantoesDe(2, intervalo(1, 3)), ...plantoesDe(3, [jan(1)], "NOITE")],
        ativos(1, 2, 3),
      );
      expect(vagasDoDia(ajustarDia(escala, jan(10), 1).plantoes, jan(10))[0].funcionarioId).toBe(3);
    });

    it("com plantões iguais, entra quem tem menos dias seguidos antes da data", () => {
      // 2 trabalhou 8 e 9 (2 seguidos antes do dia 10); 3 trabalhou 1 e 2 (0).
      const escala = escalaComSaida(
        jan(10),
        [...plantoesDe(2, [jan(8), jan(9)]), ...plantoesDe(3, [jan(1), jan(2)], "NOITE")],
        ativos(1, 2, 3),
      );
      expect(vagasDoDia(ajustarDia(escala, jan(10), 1).plantoes, jan(10))[0].funcionarioId).toBe(3);
    });

    it("com os dois empates, entra o primeiro na ordem do cadastro (id)", () => {
      const escala = escalaComSaida(
        jan(10),
        [...plantoesDe(3, [jan(1)], "NOITE"), ...plantoesDe(2, [jan(1)])],
        ativos(1, 3, 2),
      );
      expect(vagasDoDia(ajustarDia(escala, jan(10), 1).plantoes, jan(10))[0].funcionarioId).toBe(2);
    });

    it("a mesma entrada, com os funcionários em outra ordem, dá a mesma escala", () => {
      const outros = [...plantoesDe(2, [jan(1)]), ...plantoesDe(3, [jan(1)], "NOITE")];
      const a = ajustarDia(escalaComSaida(jan(10), outros, ativos(1, 2, 3)), jan(10), 1);
      const b = ajustarDia(escalaComSaida(jan(10), outros, ativos(3, 1, 2)), jan(10), 1);
      expect(a.plantoes).toEqual(b.plantoes);
    });
  });

  it("quem tem folga aprovada no dia, quem está desativado e quem já está no dia não entram (RN2, RN3)", () => {
    const escala = escalaComSaida(
      jan(10),
      plantoesDe(4, [jan(10)]), // 4 já está no dia 10, na tarde
      [...ativos(1, 2, 4), { id: 3, ativo: false }],
    );
    escala.folgasAprovadas.push({ funcionarioId: 2, data: jan(10) });
    const [vaga] = vagasDoDia(ajustarDia(escala, jan(10), 1).plantoes, jan(10));
    expect(vaga).toEqual({ data: jan(10), turno: "MANHA", funcionarioId: null, status: "LIVRE", motivo: "FUNCIONARIOS_INSUFICIENTES" });
  });

  it("7.9: o substituto não pode ficar com as folgas semanais todas no mesmo dia da semana (RN5)", () => {
    // Fevereiro de 2026 começa num domingo. Ajuste da segunda, 02/02.
    // Funcionário 2: folga nos domingos (1, 8, 15, 22) e na segunda 2; 23
    // plantões, 0 dias seguidos antes do dia 2. Pela RN6 ele viria primeiro,
    // mas, entrando no dia 2, as folgas semanais ficariam só nos domingos.
    // Pela RN4 ele poderia: 2 a 7 seriam 6 dias seguidos.
    // Funcionário 3: folga em 2, 5, 12, 18 e 25; 23 plantões e 1 dia seguido
    // antes do dia 2. Entrando, as folgas ficam em quinta (5, 12) e quarta
    // (18, 25), e a maior sequência é de 6 dias (6 a 11, 19 a 24). Entra o 3.
    const folgas2 = new Set([1, 2, 8, 15, 22]);
    const folgas3 = new Set([2, 5, 12, 18, 25]);
    const dias = intervalo(1, 28, fev);
    const escala = escalaComSaida(
      fev(2),
      [
        ...plantoesDe(2, dias.filter((_, i) => !folgas2.has(i + 1)), "TARDE"),
        ...plantoesDe(3, dias.filter((_, i) => !folgas3.has(i + 1)), "NOITE"),
      ],
      ativos(1, 2, 3),
    );
    const depois = ajustarDia(escala, fev(2), 1);
    expect(vagasDoDia(depois.plantoes, fev(2))).toEqual([ocupado(fev(2), "MANHA", 3)]);
    expect(rodizioQuebrado({ ...depois, funcionarios: ativos(2, 3) })).toEqual([]);
  });

  describe("7.11: sem substituto, a vaga fica LIVRE com o motivo (RN7, D-24)", () => {
    it("exemplo CE-09: 11 funcionários e 2 folgas aprovadas em 20/01; a vaga da Carla fica livre por folga", () => {
      const funcionarios = Array.from({ length: 11 }, (_, i) => ({ id: i + 1, ativo: true }));
      const folgasDoDia = [{ funcionarioId: 1, data: jan(20) }, { funcionarioId: 2, data: jan(20) }];
      const { plantoes } = gerarEscala({ ano: 2026, mes: 1, funcionarios, folgasAprovadas: folgasDoDia });
      const doDia = vagasDoDia(plantoes, jan(20));
      // Pré-condição: os outros 9 estão todos no dia 20.
      expect(doDia.filter((p) => p.status === "OCUPADO")).toHaveLength(9);
      const carla = doDia[0].funcionarioId;
      const folgasAprovadas = [...folgasDoDia, { funcionarioId: carla, data: jan(20) }];

      const depois = ajustarDia({ ano: 2026, mes: 1, plantoes, funcionarios, folgasAprovadas }, jan(20), carla);

      expect(vagasDoDia(depois.plantoes, jan(20))[0]).toEqual({
        data: jan(20), turno: doDia[0].turno, funcionarioId: null, status: "LIVRE", motivo: "FUNCIONARIOS_DE_FOLGA",
      });
      expect(depois.plantoes.filter((p) => p.data !== jan(20))).toEqual(plantoes.filter((p) => p.data !== jan(20)));
      expect(violacoes(depois.plantoes, { ano: 2026, mes: 1, folgasAprovadas })).toEqual([]);
      expect(contarLivres(depois.plantoes)).toBe(contarLivres(plantoes) + 1);
    });

    it("unidade com menos de 11 ativos e sem candidatos: funcionários insuficientes", () => {
      // 4 funcionários; 2 e 3 já estão no dia 10, e o 4 tem folga aprovada.
      const escala = escalaComSaida(
        jan(10),
        [ocupado(jan(10), "MANHA", 2), ocupado(jan(10), "MANHA", 3)],
        ativos(1, 2, 3, 4),
      );
      escala.folgasAprovadas.push({ funcionarioId: 4, data: jan(10) });
      expect(ajustarDia(escala, jan(10), 1).plantoes[0]).toEqual({
        data: jan(10), turno: "MANHA", funcionarioId: null, status: "LIVRE", motivo: "FUNCIONARIOS_INSUFICIENTES",
      });
    });
  });
});
