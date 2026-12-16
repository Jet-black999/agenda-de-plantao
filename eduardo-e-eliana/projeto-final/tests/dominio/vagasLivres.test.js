import { describe, expect, it } from "vitest";
import { gerarEscala } from "@/dominio/gerarEscala";
import { MINIMO_FUNCIONARIOS, motivoVagaLivre } from "@/dominio/vagaLivre";
import { violacoes } from "./regras.js";

// Tarefa 6 do plano: toda vaga LIVRE tem o motivo da RN7 (decisão D2: o
// limite é de 11 funcionários ativos).

function equipe(n) {
  return Array.from({ length: n }, (_, i) => ({ id: i + 1, ativo: true }));
}

const vagasDoTurno = (plantoes, data, turno) =>
  plantoes.filter((p) => p.data === data && p.turno === turno);

describe("motivoVagaLivre (RN7, D2)", () => {
  it("o limite é de 11 funcionários ativos", () => {
    expect(MINIMO_FUNCIONARIOS).toBe(11);
  });

  it("com menos de 11 ativos, faltam funcionários na unidade", () => {
    expect(motivoVagaLivre(0)).toBe("FUNCIONARIOS_INSUFICIENTES");
    expect(motivoVagaLivre(10)).toBe("FUNCIONARIOS_INSUFICIENTES");
  });

  it("com 11 ou mais, a vaga está livre porque há gente de folga", () => {
    expect(motivoVagaLivre(11)).toBe("FUNCIONARIOS_DE_FOLGA");
    expect(motivoVagaLivre(40)).toBe("FUNCIONARIOS_DE_FOLGA");
  });
});

describe("gerarEscala marca as vagas livres com o motivo", () => {
  it("8 funcionários: no dia 01/01, a noite tem 7 e 8 e uma vaga livre por funcionários insuficientes (2.2)", () => {
    // Calculado à mão: todos com 0 plantões, a ordem do cadastro decide.
    // Manhã 1, 2, 3; tarde 4, 5, 6; noite 7, 8 e sobra uma vaga.
    const { plantoes } = gerarEscala({ ano: 2026, mes: 1, funcionarios: equipe(8), folgasAprovadas: [] });
    expect(vagasDoTurno(plantoes, "2026-01-01", "NOITE")).toEqual([
      { data: "2026-01-01", turno: "NOITE", funcionarioId: 7, status: "OCUPADO", motivo: null },
      { data: "2026-01-01", turno: "NOITE", funcionarioId: 8, status: "OCUPADO", motivo: null },
      { data: "2026-01-01", turno: "NOITE", funcionarioId: null, status: "LIVRE", motivo: "FUNCIONARIOS_INSUFICIENTES" },
    ]);
  });

  it("10 funcionários: toda vaga livre tem funcionários insuficientes, porque o limite é 11 (D2)", () => {
    const { plantoes } = gerarEscala({ ano: 2026, mes: 1, funcionarios: equipe(10), folgasAprovadas: [] });
    const livres = plantoes.filter((p) => p.status === "LIVRE");
    expect(livres.length).toBeGreaterThan(0);
    expect(livres.every((p) => p.motivo === "FUNCIONARIOS_INSUFICIENTES")).toBe(true);
  });

  it("funcionário desativado não conta para o limite: 11 cadastrados com 1 desativado são 10 ativos", () => {
    const funcionarios = equipe(11).map((f) => (f.id === 11 ? { ...f, ativo: false } : f));
    const { plantoes } = gerarEscala({ ano: 2026, mes: 1, funcionarios, folgasAprovadas: [] });
    const livres = plantoes.filter((p) => p.status === "LIVRE");
    expect(livres.length).toBeGreaterThan(0);
    expect(livres.every((p) => p.motivo === "FUNCIONARIOS_INSUFICIENTES")).toBe(true);
  });

  it("11 funcionários e 3 folgas aprovadas no mesmo dia: as vagas livres desse dia são por folga, e os outros dias ficam completos (2.2)", () => {
    // Em 20/01 sobram 8 pessoas para 9 vagas: pelo menos 1 vaga livre.
    const folgasAprovadas = [1, 2, 3].map((id) => ({ funcionarioId: id, data: "2026-01-20" }));
    const { plantoes } = gerarEscala({ ano: 2026, mes: 1, funcionarios: equipe(11), folgasAprovadas });
    const livres = plantoes.filter((p) => p.status === "LIVRE");
    expect(livres.length).toBeGreaterThan(0);
    expect(livres.every((p) => p.data === "2026-01-20" && p.motivo === "FUNCIONARIOS_DE_FOLGA")).toBe(true);
  });

  it("sem nenhum funcionário, todas as vagas ficam livres por funcionários insuficientes (caso de borda)", () => {
    const { plantoes } = gerarEscala({ ano: 2026, mes: 2, funcionarios: [], folgasAprovadas: [] });
    expect(plantoes).toHaveLength(28 * 9);
    expect(plantoes.every((p) => p.status === "LIVRE" && p.motivo === "FUNCIONARIOS_INSUFICIENTES")).toBe(true);
  });

  it.each([0, 8, 10, 11, 12, 15])(
    "%i funcionários: nenhuma vaga LIVRE sem motivo e nenhuma OCUPADO com motivo",
    (n) => {
      const folgasAprovadas = n ? [{ funcionarioId: 1, data: "2026-01-10" }] : [];
      const { plantoes } = gerarEscala({ ano: 2026, mes: 1, funcionarios: equipe(n), folgasAprovadas });
      expect(violacoes(plantoes, { ano: 2026, mes: 1, folgasAprovadas })).toEqual([]);
    },
  );
});
