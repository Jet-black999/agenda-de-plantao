import { describe, expect, it } from "vitest";
import { gerarEscala, gerarTentativa, TENTATIVAS } from "@/dominio/gerarEscala";
import { contarLivres, rodizioQuebrado, violacoes } from "./regras.js";

// Funcionários ativos com ids de 1 a n, na ordem do cadastro.
function equipe(n) {
  return Array.from({ length: n }, (_, i) => ({ id: i + 1, ativo: true }));
}

// Ids escalados num turno de um dia, na ordem em que foram escolhidos.
function idsNoTurno(plantoes, data, turno) {
  return plantoes
    .filter((p) => p.data === data && p.turno === turno)
    .map((p) => p.funcionarioId);
}

describe("gerarEscala", () => {
  describe("cobertura completa (critério 1.1)", () => {
    const entrada = { ano: 2026, mes: 1, funcionarios: equipe(11), folgasAprovadas: [] };
    const { plantoes } = gerarEscala(entrada);

    it("11 funcionários em janeiro de 2026: 31 dias × 9 vagas = 279 plantões", () => {
      expect(plantoes).toHaveLength(279);
    });

    it("todos os plantões estão OCUPADO, com 3 por turno", () => {
      expect(plantoes.every((p) => p.status === "OCUPADO")).toBe(true);
      expect(violacoes(plantoes, { ano: 2026, mes: 1 })).toEqual([]);
    });
  });

  describe("ordem de escolha (RN6), calculada à mão", () => {
    const { plantoes } = gerarEscala({
      ano: 2026,
      mes: 1,
      funcionarios: equipe(11),
      folgasAprovadas: [],
    });

    it("01/01: todos com 0 plantões, a ordem do cadastro decide", () => {
      expect(idsNoTurno(plantoes, "2026-01-01", "MANHA")).toEqual([1, 2, 3]);
      expect(idsNoTurno(plantoes, "2026-01-01", "TARDE")).toEqual([4, 5, 6]);
      expect(idsNoTurno(plantoes, "2026-01-01", "NOITE")).toEqual([7, 8, 9]);
    });

    it("02/01: quem tem menos plantões no mês (10 e 11) entra primeiro", () => {
      // 10 e 11 têm 0 plantões; de 1 a 9, todos têm 1 plantão e 1 dia
      // seguido, então o empate é decidido pela ordem do cadastro.
      expect(idsNoTurno(plantoes, "2026-01-02", "MANHA")).toEqual([10, 11, 1]);
      expect(idsNoTurno(plantoes, "2026-01-02", "TARDE")).toEqual([2, 3, 4]);
      expect(idsNoTurno(plantoes, "2026-01-02", "NOITE")).toEqual([5, 6, 7]);
    });
  });

  describe("determinismo (RN6)", () => {
    const entrada = { ano: 2026, mes: 1, funcionarios: equipe(12), folgasAprovadas: [] };

    it("a mesma entrada gera sempre a mesma escala", () => {
      expect(gerarEscala(entrada)).toEqual(gerarEscala(entrada));
    });

    it("a ordem em que os funcionários chegam não muda a escala", () => {
      const invertida = { ...entrada, funcionarios: [...entrada.funcionarios].reverse() };
      expect(gerarEscala(invertida)).toEqual(gerarEscala(entrada));
    });
  });
});

describe("duas tentativas (RN4, decisão D6)", () => {
  const semFolgas = { ano: 2026, mes: 1, funcionarios: equipe(11), folgasAprovadas: [] };
  // Teste extra do plano (D6): 2 folgas aprovadas no mesmo dia.
  const comFolgas = {
    ...semFolgas,
    folgasAprovadas: [
      { funcionarioId: 1, data: "2026-01-20" },
      { funcionarioId: 2, data: "2026-01-20" },
    ],
  };

  it("a tentativa A tem teto de 5 dias seguidos, e a B, de 6", () => {
    expect(TENTATIVAS.A.teto).toBe(5);
    expect(TENTATIVAS.B.teto).toBe(6);
  });

  it("na tentativa A, ninguém trabalha mais de 5 dias seguidos", () => {
    for (const entrada of [semFolgas, comFolgas]) {
      const { plantoes } = gerarTentativa(entrada, TENTATIVAS.A);
      expect(violacoes(plantoes, { ...entrada, limiteSeguidos: 5 })).toEqual([]);
    }
  });

  it("sem folgas aprovadas, vale a tentativa A, sem vagas livres", () => {
    const escala = gerarEscala(semFolgas);
    expect(escala).toEqual(gerarTentativa(semFolgas, TENTATIVAS.A));
    expect(contarLivres(escala.plantoes)).toBe(0);
  });

  it("11 funcionários e 2 folgas no mesmo dia: não há mais vagas livres que na tentativa B", () => {
    const escala = gerarEscala(comFolgas);
    const b = gerarTentativa(comFolgas, TENTATIVAS.B);
    expect(contarLivres(escala.plantoes)).toBeLessThanOrEqual(contarLivres(b.plantoes));
    expect(violacoes(escala.plantoes, comFolgas)).toEqual([]);
  });

  it("vale a A se ela não tiver mais vagas livres que a B; senão, vale a B", () => {
    for (const entrada of [semFolgas, comFolgas]) {
      const a = gerarTentativa(entrada, TENTATIVAS.A);
      const b = gerarTentativa(entrada, TENTATIVAS.B);
      const esperada = contarLivres(a.plantoes) <= contarLivres(b.plantoes) ? a : b;
      expect(gerarEscala(entrada)).toEqual(esperada);
    }
  });
});

// Achado M1 da revisão final (tarefa 19): com folgas aprovadas, a ordem da RN6
// sozinha pode deixar as folgas semanais de alguém todas no mesmo dia da semana.
describe("rodízio da folga semanal com folgas aprovadas (RN5)", () => {
  // Setembro de 2026, 11 funcionários. Sem a correção, vale a tentativa B
  // (a A deixa 2 vagas livres) e o funcionário 5 fica com as folgas semanais
  // em 14/09, 21/09 e 28/09, todas segundas-feiras.
  const entrada = {
    ano: 2026,
    mes: 9,
    funcionarios: equipe(11),
    folgasAprovadas: [
      { funcionarioId: 5, data: "2026-09-01" },
      { funcionarioId: 5, data: "2026-09-04" },
      { funcionarioId: 5, data: "2026-09-07" },
      { funcionarioId: 4, data: "2026-09-28" },
      { funcionarioId: 10, data: "2026-09-19" },
      { funcionarioId: 1, data: "2026-09-01" },
    ],
  };
  const { plantoes } = gerarEscala(entrada);

  it("ninguém fica com as folgas semanais todas no mesmo dia da semana", () => {
    expect(rodizioQuebrado({ ...entrada, plantoes })).toEqual([]);
  });

  it("a escala continua respeitando RN1 a RN4, sem vagas livres", () => {
    expect(violacoes(plantoes, entrada)).toEqual([]);
    expect(contarLivres(plantoes)).toBe(0);
  });

  it("cada funcionário tem o mesmo total de plantões que teria sem a correção", () => {
    const total = (ps) =>
      entrada.funcionarios.map(({ id }) => ps.filter((p) => p.funcionarioId === id).length);
    const b = gerarTentativa(entrada, TENTATIVAS.B);
    expect(total(plantoes)).toEqual(total(b.plantoes));
  });
});
