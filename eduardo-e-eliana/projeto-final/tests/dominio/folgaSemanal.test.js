import { describe, expect, it } from "vitest";
import { diasDoMes } from "@/dominio/datas";
import { gerarEscala, gerarTentativa, TENTATIVAS } from "@/dominio/gerarEscala";
import { cumpreRodizio } from "@/dominio/rodizio";
import { contarLivres, rodizioQuebrado, violacoes } from "./regras.js";

// Tarefa 5 do plano: a folga semanal é rotativa, sem dia fixo (D4), e cai em
// pelo menos 2 dias da semana diferentes no mês (critério 1.5, RN5).

function equipe(n) {
  return Array.from({ length: n }, (_, i) => ({ id: i + 1, ativo: true }));
}

const MESES = [
  { ano: 2026, mes: 2, dias: 28 },
  { ano: 2026, mes: 4, dias: 30 },
  { ano: 2026, mes: 1, dias: 31 },
];

describe("folga semanal em dias da semana diferentes (tarefa 5, critério 1.5)", () => {
  for (const { ano, mes, dias } of MESES) {
    for (const n of [11, 12, 15]) {
      it(`${n} funcionários, ${dias} dias, sem folgas aprovadas: as folgas semanais de cada um caem em pelo menos 2 dias da semana`, () => {
        const entrada = { ano, mes, funcionarios: equipe(n), folgasAprovadas: [] };
        const { plantoes } = gerarEscala(entrada);
        expect(rodizioQuebrado({ ...entrada, plantoes })).toEqual([]);
      });
    }
  }
});

describe("folgas aprovadas cobrindo todos os dias sem plantão (caso de borda da RN5)", () => {
  // Fevereiro de 2026, 12 funcionários. O funcionário 1 tem folga aprovada de
  // 07/02 a 28/02. De 01/02 a 06/02 ele trabalha no máximo 5 dias (teto da
  // tentativa A) ou 6 (B), então fica com no máximo 1 folga semanal: a RN5 não
  // se aplica a ele. Com 12, os outros continuam sendo 11; com menos de 11
  // disponíveis, a RN5 é um caso em aberto (revisao.md, achado M3).
  const ano = 2026;
  const mes = 2;
  const dias = diasDoMes(ano, mes);
  const folgasAprovadas = dias.slice(6).map((data) => ({ funcionarioId: 1, data }));
  const entrada = { ano, mes, funcionarios: equipe(12), folgasAprovadas };
  const { plantoes } = gerarEscala(entrada);

  it("o funcionário 1 fica com menos de 2 folgas semanais", () => {
    const comPlantao = new Set(plantoes.filter((p) => p.funcionarioId === 1).map((p) => p.data));
    const aprovadas = new Set(folgasAprovadas.map((f) => f.data));
    const semanais = dias.filter((d) => !comPlantao.has(d) && !aprovadas.has(d));
    expect(semanais.length).toBeLessThan(2);
  });

  it("a regra considera o rodízio cumprido, e a escala passa na conferência", () => {
    expect(rodizioQuebrado({ ...entrada, plantoes })).toEqual([]);
    expect(violacoes(plantoes, entrada)).toEqual([]);
  });

  it("quem tem 1 folga semanal ou nenhuma não tem rodízio a cumprir", () => {
    const aprovadas = new Set(dias.slice(1));
    expect(cumpreRodizio(dias, new Set(), aprovadas)).toBe(true); // 1 folga semanal (01/02)
    expect(cumpreRodizio(dias, new Set([dias[0]]), aprovadas)).toBe(true); // nenhuma
  });

  it("quem tem 2 folgas semanais no mesmo dia da semana quebra o rodízio", () => {
    // 01/02 e 08/02 de 2026 são domingos; os outros dias são plantão.
    const comPlantao = new Set(dias.filter((d) => d !== "2026-02-01" && d !== "2026-02-08"));
    expect(cumpreRodizio(dias, comPlantao, new Set())).toBe(false);
  });
});

describe("menos de 11 funcionários disponíveis: cobrir os turnos vem antes do rodízio (RN5, caso de borda)", () => {
  // Com 10 funcionários, cada um trabalha 6 dias e folga 1, e a folga cai
  // sempre no mesmo dia da semana. A spec não exige o rodízio nesse caso: a
  // escala não deixa nenhuma vaga livre a mais para cumpri-lo.
  const entrada = { ano: 2026, mes: 1, funcionarios: equipe(10), folgasAprovadas: [] };
  const { plantoes } = gerarEscala(entrada);

  it("a escala tem as mesmas vagas livres da tentativa com limite de 6, sem violar RN1 a RN4", () => {
    expect(contarLivres(plantoes)).toBe(contarLivres(gerarTentativa(entrada, TENTATIVAS.B).plantoes));
    expect(violacoes(plantoes, entrada)).toEqual([]);
  });

  it("o rodízio não é cumprido, e isso é aceito pela spec", () => {
    expect(rodizioQuebrado({ ...entrada, plantoes })).toHaveLength(10);
  });
});
