import { describe, expect, it } from "vitest";
import {
  diasSeguidosAntes,
  diasSeguidosDepois,
  estaDisponivel,
  TETO_DIAS_SEGUIDOS,
} from "@/dominio/disponibilidade";

const bruno = { id: 2, ativo: true };

// Datas de janeiro de 2026, de `inicio` a `fim`, inclusive.
function janeiro(inicio, fim) {
  const datas = [];
  for (let dia = inicio; dia <= fim; dia++) {
    datas.push(`2026-01-${String(dia).padStart(2, "0")}`);
  }
  return datas;
}

function situacao(campos) {
  return {
    funcionario: bruno,
    data: "2026-01-10",
    folgasAprovadas: [],
    diasComPlantao: [],
    limite: 6,
    ...campos,
  };
}

describe("estaDisponivel", () => {
  it("sem folga, sem plantão e ativo, está disponível", () => {
    expect(estaDisponivel(situacao({}))).toBe(true);
  });

  it("com folga aprovada no dia, não está disponível (1.2)", () => {
    const folgasAprovadas = [{ funcionarioId: 2, data: "2026-01-10" }];
    expect(estaDisponivel(situacao({ folgasAprovadas }))).toBe(false);
  });

  it("folga de outro funcionário no dia, ou dele em outro dia, não impede", () => {
    const folgasAprovadas = [
      { funcionarioId: 3, data: "2026-01-10" },
      { funcionarioId: 2, data: "2026-01-11" },
    ];
    expect(estaDisponivel(situacao({ folgasAprovadas }))).toBe(true);
  });

  it("já escalado em outro turno do dia, não está disponível (1.4)", () => {
    const diasComPlantao = ["2026-01-10"];
    expect(estaDisponivel(situacao({ diasComPlantao }))).toBe(false);
  });

  it("funcionário desativado não está disponível", () => {
    const funcionario = { id: 2, ativo: false };
    expect(estaDisponivel(situacao({ funcionario }))).toBe(false);
  });

  describe("na geração, o teto da tentativa (1.3, D6)", () => {
    it("teto 5: com plantão de 05 a 09, chegou ao teto e não pega o dia 10", () => {
      const diasComPlantao = janeiro(5, 9); // 5 dias + o dia 10 = 6
      expect(estaDisponivel(situacao({ diasComPlantao, limite: 5 }))).toBe(false);
    });

    it("teto 5: com plantão de 06 a 09, pega o dia 10 (5º dia seguido)", () => {
      const diasComPlantao = janeiro(6, 9); // 4 dias + o dia 10 = 5
      expect(estaDisponivel(situacao({ diasComPlantao, limite: 5 }))).toBe(true);
    });

    it("teto 6: com plantão de 04 a 09, chegou ao teto e não pega o dia 10", () => {
      const diasComPlantao = janeiro(4, 9); // 6 dias + o dia 10 = 7
      expect(estaDisponivel(situacao({ diasComPlantao, limite: 6 }))).toBe(false);
    });

    it("teto 6: com plantão de 05 a 09, pega o dia 10 (6º dia seguido)", () => {
      const diasComPlantao = janeiro(5, 9); // 5 dias + o dia 10 = 6
      expect(estaDisponivel(situacao({ diasComPlantao, limite: 6 }))).toBe(true);
    });

    it("um dia de folga no meio zera a sequência", () => {
      // 01 a 04 e 06 a 09: a sequência que encosta no dia 10 tem 4 dias.
      const diasComPlantao = [...janeiro(1, 4), ...janeiro(6, 9)];
      expect(estaDisponivel(situacao({ diasComPlantao, limite: 5 }))).toBe(true);
    });
  });

  describe("no ajuste, conta os dias antes e depois (4.4)", () => {
    it("Bruno com plantão de 11 a 16 não pode entrar no dia 10 (7 seguidos)", () => {
      const diasComPlantao = janeiro(11, 16);
      expect(estaDisponivel(situacao({ diasComPlantao }))).toBe(false);
    });

    it("Bruno com plantão de 11 a 15 pode entrar no dia 10 (6 seguidos)", () => {
      const diasComPlantao = janeiro(11, 15);
      expect(estaDisponivel(situacao({ diasComPlantao }))).toBe(true);
    });

    it("plantão de 07 a 09 e de 11 a 13: entrar no dia 10 daria 7 seguidos", () => {
      const diasComPlantao = [...janeiro(7, 9), ...janeiro(11, 13)];
      expect(estaDisponivel(situacao({ diasComPlantao }))).toBe(false);
    });

    it("plantão de 08 a 09 e de 11 a 13: entrar no dia 10 dá 6 seguidos", () => {
      const diasComPlantao = [...janeiro(8, 9), ...janeiro(11, 13)];
      expect(estaDisponivel(situacao({ diasComPlantao }))).toBe(true);
    });
  });
});

describe("diasSeguidosAntes e diasSeguidosDepois", () => {
  it("contam só a sequência que encosta na data", () => {
    const dias = [...janeiro(2, 3), ...janeiro(6, 9), ...janeiro(11, 12), "2026-01-14"];
    expect(diasSeguidosAntes(dias, "2026-01-10")).toBe(4); // 06 a 09
    expect(diasSeguidosDepois(dias, "2026-01-10")).toBe(2); // 11 e 12
  });

  it("sem plantão encostado na data, devolvem 0", () => {
    expect(diasSeguidosAntes([], "2026-01-10")).toBe(0);
    expect(diasSeguidosDepois(["2026-01-12"], "2026-01-10")).toBe(0);
  });

  it("atravessam a virada do mês", () => {
    const dias = ["2026-01-30", "2026-01-31", "2026-02-02"];
    expect(diasSeguidosAntes(dias, "2026-02-01")).toBe(2);
    expect(diasSeguidosDepois(dias, "2026-02-01")).toBe(1);
  });
});

describe("limite padrão (RN4)", () => {
  // Sem `limite`, vale o da regra: 6 dias seguidos. Os dois casos juntos
  // garantem que o padrão é 6, e não "nenhum limite" nem "ninguém disponível".
  function semLimite(campos) {
    const { limite: _ignorado, ...resto } = situacao(campos);
    return resto;
  }

  it("sem limite informado, com plantão de 05 a 09, pega o dia 10 (6 seguidos)", () => {
    expect(estaDisponivel(semLimite({ diasComPlantao: janeiro(5, 9) }))).toBe(true);
  });

  it("sem limite informado, com plantão de 04 a 09, não pega o dia 10 (7 seguidos)", () => {
    expect(estaDisponivel(semLimite({ diasComPlantao: janeiro(4, 9) }))).toBe(false);
  });

  it("o limite da regra é 6", () => {
    expect(TETO_DIAS_SEGUIDOS).toBe(6);
  });
});
