import { describe, expect, it } from "vitest";
import { contarLivres, violacoes } from "./regras.js";

// Testes do verificador de regras (plano, tarefa 3). Ele é usado pelos testes
// da geração e do ajuste, então precisa ele mesmo acusar cada regra quebrada.

const TURNOS = ["MANHA", "TARDE", "NOITE"];

// Escala válida, montada à mão, para fevereiro de 2026 (28 dias) com 12
// funcionários em 4 grupos de 3: no dia d, o grupo d % 4 folga e os outros
// três ocupam manhã, tarde e noite. Cada pessoa trabalha 3 dias e folga 1, então
// ninguém passa de 3 dias seguidos e ninguém pega dois turnos no mesmo dia.
function escalaValida() {
  const grupos = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
    [10, 11, 12],
  ];
  const plantoes = [];
  for (let d = 0; d < 28; d++) {
    const data = `2026-02-${String(d + 1).padStart(2, "0")}`;
    const trabalham = grupos.filter((_, g) => g !== d % 4);
    TURNOS.forEach((turno, t) => {
      for (const funcionarioId of trabalham[t]) {
        plantoes.push({ data, turno, funcionarioId, status: "OCUPADO", motivo: null });
      }
    });
  }
  return plantoes;
}

const contexto = { ano: 2026, mes: 2, folgasAprovadas: [] };

describe("violacoes", () => {
  it("escala válida não tem violações", () => {
    expect(violacoes(escalaValida(), contexto)).toEqual([]);
  });

  it("acusa dia com menos de 3 vagas num turno (estrutura, RN1)", () => {
    const plantoes = escalaValida().slice(1); // tira uma vaga da manhã de 01/02
    expect(violacoes(plantoes, contexto).join("\n")).toMatch(/RN1.*2026-02-01.*MANHA/);
  });

  it("acusa funcionário em duas vagas do mesmo dia (RN2)", () => {
    const plantoes = escalaValida();
    // 01/02: o grupo 0 folga; o grupo 1 (4, 5, 6) está na manhã e o grupo 2
    // (7, 8, 9) na tarde. Troca o 7 da tarde pelo 4, que já está na manhã.
    const vaga = plantoes.find((p) => p.data === "2026-02-01" && p.funcionarioId === 7);
    vaga.funcionarioId = 4;
    expect(violacoes(plantoes, contexto).join("\n")).toMatch(/RN2.*4.*2026-02-01/);
  });

  it("acusa funcionário escalado em dia de folga aprovada (RN3)", () => {
    // Em 02/02 (d = 1) o grupo 1 folga, então o 1 trabalha.
    const folgasAprovadas = [{ funcionarioId: 1, data: "2026-02-02" }];
    const erros = violacoes(escalaValida(), { ...contexto, folgasAprovadas });
    expect(erros.join("\n")).toMatch(/RN3.*1.*2026-02-02/);
  });

  it("acusa mais dias seguidos que o limite (RN4)", () => {
    // Na escala válida cada pessoa trabalha 3 dias seguidos. Com limite 2,
    // todos os 12 passam do limite.
    const erros = violacoes(escalaValida(), { ...contexto, limiteSeguidos: 2 });
    expect(erros.filter((e) => e.startsWith("RN4"))).toHaveLength(12);
  });

  it("sem limite informado, vale 6 dias seguidos (RN4)", () => {
    // A manhã de 01/02 a 07/02 passa para os funcionários 100, 101 e 102, que
    // não aparecem em mais nenhum dia: cada um fica com 7 dias seguidos.
    const plantoes = escalaValida();
    for (let dia = 1; dia <= 7; dia++) {
      const data = `2026-02-0${dia}`;
      const manha = plantoes.filter((p) => p.data === data && p.turno === "MANHA");
      manha.forEach((p, i) => {
        p.funcionarioId = 100 + i;
      });
    }
    const erros = violacoes(plantoes, contexto).filter((e) => e.startsWith("RN4"));
    expect(erros).toHaveLength(3);
  });

  it("acusa vaga OCUPADO sem funcionário e vaga LIVRE com funcionário", () => {
    const plantoes = escalaValida();
    plantoes[0].funcionarioId = null;
    plantoes[1].status = "LIVRE";
    const texto = violacoes(plantoes, contexto).join("\n");
    expect(texto).toMatch(/OCUPADO sem funcionário/);
    expect(texto).toMatch(/LIVRE com funcionário/);
  });

  // Tarefa 6: toda vaga LIVRE tem o motivo da RN7, e vaga OCUPADO não tem.
  it("acusa vaga LIVRE sem motivo e vaga OCUPADO com motivo (RN7)", () => {
    const plantoes = escalaValida();
    Object.assign(plantoes[0], { funcionarioId: null, status: "LIVRE", motivo: null });
    plantoes[1].motivo = "FUNCIONARIOS_DE_FOLGA";
    const texto = violacoes(plantoes, contexto).join("\n");
    expect(texto).toMatch(/RN7: vaga LIVRE sem motivo em 2026-02-01 MANHA/);
    expect(texto).toMatch(/RN7: vaga OCUPADO com motivo em 2026-02-01 MANHA/);
  });

  it("aceita vaga LIVRE com um dos dois motivos da RN7", () => {
    const plantoes = escalaValida();
    Object.assign(plantoes[0], { funcionarioId: null, status: "LIVRE", motivo: "FUNCIONARIOS_DE_FOLGA" });
    Object.assign(plantoes[1], { funcionarioId: null, status: "LIVRE", motivo: "FUNCIONARIOS_INSUFICIENTES" });
    expect(violacoes(plantoes, contexto)).toEqual([]);
  });
});

describe("contarLivres", () => {
  it("conta as vagas LIVRE", () => {
    const plantoes = escalaValida();
    plantoes[0] = { ...plantoes[0], funcionarioId: null, status: "LIVRE" };
    plantoes[5] = { ...plantoes[5], funcionarioId: null, status: "LIVRE" };
    expect(contarLivres(plantoes)).toBe(2);
    expect(contarLivres(escalaValida())).toBe(0);
  });
});
