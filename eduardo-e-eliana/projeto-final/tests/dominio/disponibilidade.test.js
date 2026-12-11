import { describe, expect, it } from "vitest";
import { estaDisponivel } from "@/dominio/disponibilidade";

// Situação base: Ana, ativa, sem folga, sem plantão no mês, pedida para 10/01/2026.
// Cada teste muda só o que interessa à regra testada.
function situacao(mudancas = {}) {
  return {
    funcionario: { id: 1, ativo: true },
    data: "2026-01-10",
    folgasAprovadas: [],
    escaladosNoDia: new Set(),
    diasTrabalhados: new Set(),
    teto: 6,
    ...mudancas,
  };
}

// Datas de janeiro de 2026, do dia `de` ao dia `ate`.
function janeiro(de, ate) {
  const datas = [];
  for (let dia = de; dia <= ate; dia++) {
    datas.push(`2026-01-${String(dia).padStart(2, "0")}`);
  }
  return datas;
}

describe("estaDisponivel", () => {
  it("sem nenhum impedimento, está disponível", () => {
    expect(estaDisponivel(situacao())).toBe(true);
  });

  describe("folga aprovada (1.2)", () => {
    it("com folga aprovada no dia, não está disponível", () => {
      const folgasAprovadas = [{ funcionarioId: 1, data: "2026-01-10" }];
      expect(estaDisponivel(situacao({ folgasAprovadas }))).toBe(false);
    });

    it("folga aprovada em outro dia não impede", () => {
      const folgasAprovadas = [{ funcionarioId: 1, data: "2026-01-11" }];
      expect(estaDisponivel(situacao({ folgasAprovadas }))).toBe(true);
    });

    it("folga de outro funcionário no mesmo dia não impede", () => {
      const folgasAprovadas = [{ funcionarioId: 2, data: "2026-01-10" }];
      expect(estaDisponivel(situacao({ folgasAprovadas }))).toBe(true);
    });
  });

  describe("um turno por dia (1.4)", () => {
    it("já escalado em outro turno do dia, não está disponível", () => {
      const escaladosNoDia = new Set([1]);
      expect(estaDisponivel(situacao({ escaladosNoDia }))).toBe(false);
    });

    it("outro funcionário escalado no dia não impede", () => {
      const escaladosNoDia = new Set([2, 3]);
      expect(estaDisponivel(situacao({ escaladosNoDia }))).toBe(true);
    });
  });

  describe("teto de dias seguidos na geração (1.3, D6)", () => {
    it("com teto 5, quem trabalhou de 5 a 9 (5 dias) não entra no dia 10", () => {
      const diasTrabalhados = new Set(janeiro(5, 9));
      expect(estaDisponivel(situacao({ diasTrabalhados, teto: 5 }))).toBe(false);
    });

    it("com teto 5, quem trabalhou de 6 a 9 (4 dias) entra no dia 10", () => {
      const diasTrabalhados = new Set(janeiro(6, 9));
      expect(estaDisponivel(situacao({ diasTrabalhados, teto: 5 }))).toBe(true);
    });

    it("com teto 6, quem trabalhou de 5 a 9 (5 dias) entra no dia 10", () => {
      const diasTrabalhados = new Set(janeiro(5, 9));
      expect(estaDisponivel(situacao({ diasTrabalhados, teto: 6 }))).toBe(true);
    });

    it("com teto 6, quem trabalhou de 4 a 9 (6 dias) não entra no dia 10", () => {
      const diasTrabalhados = new Set(janeiro(4, 9));
      expect(estaDisponivel(situacao({ diasTrabalhados, teto: 6 }))).toBe(false);
    });

    it("uma folga no meio zera a contagem: trabalhou 3 a 7 e 9, entra no dia 10", () => {
      const diasTrabalhados = new Set([...janeiro(3, 7), "2026-01-09"]);
      expect(estaDisponivel(situacao({ diasTrabalhados, teto: 5 }))).toBe(true);
    });

    it("conta dias seguidos do mês anterior: trabalhou 26 a 31/01, não entra em 01/02", () => {
      const diasTrabalhados = new Set(janeiro(26, 31));
      const data = "2026-02-01";
      expect(estaDisponivel(situacao({ diasTrabalhados, data }))).toBe(false);
    });
  });

  describe("ajuste: conta os dias antes e depois (4.4, RN4)", () => {
    it("com plantão de 11 a 16, não entra no dia 10 (ficaria com 7 seguidos)", () => {
      const diasTrabalhados = new Set(janeiro(11, 16));
      expect(estaDisponivel(situacao({ diasTrabalhados }))).toBe(false);
    });

    it("com plantão de 11 a 15, entra no dia 10 (fica com 6 seguidos)", () => {
      const diasTrabalhados = new Set(janeiro(11, 15));
      expect(estaDisponivel(situacao({ diasTrabalhados }))).toBe(true);
    });

    it("com 7 a 9 e 11 a 13, não entra no dia 10 (3 + 1 + 3 = 7 seguidos)", () => {
      const diasTrabalhados = new Set([...janeiro(7, 9), ...janeiro(11, 13)]);
      expect(estaDisponivel(situacao({ diasTrabalhados }))).toBe(false);
    });

    it("com 7 a 9 e 11 a 12, entra no dia 10 (3 + 1 + 2 = 6 seguidos)", () => {
      const diasTrabalhados = new Set([...janeiro(7, 9), ...janeiro(11, 12)]);
      expect(estaDisponivel(situacao({ diasTrabalhados }))).toBe(true);
    });
  });

  describe("funcionário desativado", () => {
    it("funcionário desativado não está disponível", () => {
      const funcionario = { id: 1, ativo: false };
      expect(estaDisponivel(situacao({ funcionario }))).toBe(false);
    });
  });

  it("sem teto informado, vale o limite da regra: 6 dias seguidos", () => {
    const { teto: _ignorado, ...semTeto } = situacao({
      diasTrabalhados: new Set(janeiro(4, 9)),
    });
    expect(estaDisponivel(semTeto)).toBe(false);
  });
});
