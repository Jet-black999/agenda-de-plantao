import { describe, expect, it } from "vitest";
import { gerarEscala } from "@/dominio/gerarEscala";
import { violacoes } from "./regras.js";

// Tarefa 4 do plano: regras de descanso em meses reais (critérios 1.2, 1.3 e
// 1.4), com o verificador da tarefa 3. Meses: fevereiro de 2026 (28 dias),
// abril de 2026 (30) e janeiro de 2026 (31).

const MESES = [
  { ano: 2026, mes: 2, dias: 28 },
  { ano: 2026, mes: 4, dias: 30 },
  { ano: 2026, mes: 1, dias: 31 },
];
const EQUIPES = [11, 12, 15];

function equipe(n) {
  return Array.from({ length: n }, (_, i) => ({ id: i + 1, ativo: true }));
}

const data = (ano, mes, dia) =>
  `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;

// Folgas aprovadas fixas: duas no mesmo dia, no meio do mês, e duas seguidas de
// um mesmo funcionário perto do fim.
function folgasDe(ano, mes) {
  return [
    { funcionarioId: 1, data: data(ano, mes, 10) },
    { funcionarioId: 2, data: data(ano, mes, 10) },
    { funcionarioId: 3, data: data(ano, mes, 20) },
    { funcionarioId: 3, data: data(ano, mes, 21) },
  ];
}

describe("regras de descanso em meses de 28 a 31 dias (tarefa 4)", () => {
  for (const { ano, mes, dias } of MESES) {
    for (const n of EQUIPES) {
      describe(`${n} funcionários, ${dias} dias (${data(ano, mes, 1).slice(0, 7)})`, () => {
        it("sem folgas aprovadas, ninguém trabalha mais de 5 dias seguidos nem em dois turnos no dia (1.3, 1.4, D6)", () => {
          const entrada = { ano, mes, funcionarios: equipe(n), folgasAprovadas: [] };
          const { plantoes } = gerarEscala(entrada);
          expect(violacoes(plantoes, { ...entrada, limiteSeguidos: 5 })).toEqual([]);
        });

        it("com folgas aprovadas, ninguém passa de 6 dias seguidos, ninguém está em dois turnos no dia e ninguém trabalha na folga (1.2, 1.3, 1.4)", () => {
          const entrada = { ano, mes, funcionarios: equipe(n), folgasAprovadas: folgasDe(ano, mes) };
          const { plantoes } = gerarEscala(entrada);
          expect(violacoes(plantoes, { ...entrada, limiteSeguidos: 6 })).toEqual([]);
          for (const folga of entrada.folgasAprovadas) {
            const escalado = plantoes.some(
              (p) => p.funcionarioId === folga.funcionarioId && p.data === folga.data,
            );
            expect(escalado).toBe(false);
          }
        });
      });
    }
  }
});
