import { describe, expect, it } from "vitest";
import { resumirMes } from "@/dominio/resumoMes";

// Tarefa 13: o resumo do mês mostrado ao gestor no topo da escala
// (protótipo, Main.dc.html: dias completos, turnos incompletos e vagas livres).

const ocupado = (data, turno, funcionarioId) => ({ data, turno, funcionarioId, status: "OCUPADO" });
const livre = (data, turno) => ({ data, turno, funcionarioId: null, status: "LIVRE" });

function diaCompleto(data, primeiroId) {
  return ["MANHA", "TARDE", "NOITE"].flatMap((turno, t) =>
    [0, 1, 2].map((v) => ocupado(data, turno, primeiroId + t * 3 + v)),
  );
}

describe("resumirMes", () => {
  it("um mês sem vagas livres tem todos os dias completos", () => {
    const plantoes = [...diaCompleto("2026-01-01", 1), ...diaCompleto("2026-01-02", 1)];
    expect(resumirMes(plantoes, ["2026-01-01", "2026-01-02"])).toEqual({
      diasCompletos: 2,
      turnosIncompletos: 0,
      vagasLivres: 0,
    });
  });

  it("conta os turnos com alguma vaga livre e o total de vagas livres", () => {
    // Dia 2: manhã com 1 vaga livre, tarde completa, noite com 2 vagas livres.
    const dia2 = [
      ocupado("2026-01-02", "MANHA", 1), ocupado("2026-01-02", "MANHA", 2), livre("2026-01-02", "MANHA"),
      ocupado("2026-01-02", "TARDE", 3), ocupado("2026-01-02", "TARDE", 4), ocupado("2026-01-02", "TARDE", 5),
      ocupado("2026-01-02", "NOITE", 6), livre("2026-01-02", "NOITE"), livre("2026-01-02", "NOITE"),
    ];
    const plantoes = [...diaCompleto("2026-01-01", 1), ...dia2];
    expect(resumirMes(plantoes, ["2026-01-01", "2026-01-02"])).toEqual({
      diasCompletos: 1,
      turnosIncompletos: 2,
      vagasLivres: 3,
    });
  });
});
