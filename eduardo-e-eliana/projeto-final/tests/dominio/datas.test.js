import { describe, expect, it } from "vitest";
import { diasDoMes, hojeEmBrasilia, podePedirFolga, somarDias } from "@/dominio/datas";

describe("diasDoMes", () => {
  it("janeiro de 2026 tem 31 dias", () => {
    expect(diasDoMes(2026, 1)).toHaveLength(31);
  });

  it("fevereiro de 2026 tem 28 dias", () => {
    expect(diasDoMes(2026, 2)).toHaveLength(28);
  });

  it("fevereiro de 2028 tem 29 dias (ano bissexto)", () => {
    expect(diasDoMes(2028, 2)).toHaveLength(29);
  });

  it("a primeira data de março de 2026 é 2026-03-01", () => {
    expect(diasDoMes(2026, 3)[0]).toBe("2026-03-01");
  });

  it("devolve as datas em ordem, no formato AAAA-MM-DD", () => {
    const dias = diasDoMes(2026, 2);
    expect(dias[8]).toBe("2026-02-09");
    expect(dias.at(-1)).toBe("2026-02-28");
  });
});

describe("somarDias", () => {
  it("soma um dia na virada do mês", () => {
    expect(somarDias("2026-01-31", 1)).toBe("2026-02-01");
  });

  it("soma um dia na virada do ano", () => {
    expect(somarDias("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("volta um dia de março para fevereiro de ano comum", () => {
    expect(somarDias("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("volta um dia de março para fevereiro de ano bissexto", () => {
    expect(somarDias("2028-03-01", -1)).toBe("2028-02-29");
  });
});

// "Hoje" é a data em Brasília (spec, Definições), mesmo com o servidor em UTC.
// Brasília está 3 horas atrás do UTC (sem horário de verão desde 2019).
describe("hojeEmBrasilia", () => {
  it("às 01h30 UTC de 29/01 ainda é 28/01 em Brasília (22h30)", () => {
    expect(hojeEmBrasilia(new Date("2026-01-29T01:30:00Z"))).toBe("2026-01-28");
  });

  it("às 03h00 UTC de 29/01 já é 29/01 em Brasília (meia-noite)", () => {
    expect(hojeEmBrasilia(new Date("2026-01-29T03:00:00Z"))).toBe("2026-01-29");
  });

  it("às 02h59 UTC de 01/01/2027 ainda é 31/12/2026 em Brasília", () => {
    expect(hojeEmBrasilia(new Date("2027-01-01T02:59:00Z"))).toBe("2026-12-31");
  });
});

// Tarefa 8 (specs/004-pedir-folga/tasks.md, 8.1): antecedência mínima de 7 dias
// de calendário (RN9, critério 4.6). Valores contados à mão no calendário.
describe("podePedirFolga", () => {
  it("hoje 05/01, folga 12/01 (7 dias): aceito", () => {
    expect(podePedirFolga("2026-01-12", "2026-01-05")).toBe(true);
  });

  it("hoje 28/01, folga 03/02 (6 dias, virada de mês): recusado", () => {
    expect(podePedirFolga("2026-02-03", "2026-01-28")).toBe(false);
  });

  it("hoje 28/01, folga 04/02 (7 dias, virada de mês): aceito", () => {
    expect(podePedirFolga("2026-02-04", "2026-01-28")).toBe(true);
  });

  it("folga no próprio dia de hoje: recusado", () => {
    expect(podePedirFolga("2026-01-05", "2026-01-05")).toBe(false);
  });

  it("folga numa data que já passou: recusado", () => {
    expect(podePedirFolga("2026-01-01", "2026-01-05")).toBe(false);
  });

  it("hoje 26/12/2026, folga 02/01/2027 (7 dias, virada de ano): aceito", () => {
    expect(podePedirFolga("2027-01-02", "2026-12-26")).toBe(true);
  });

  it("hoje 05/01/2026, folga 05/01/2027: aceito, porque não há prazo máximo (D-18)", () => {
    expect(podePedirFolga("2027-01-05", "2026-01-05")).toBe(true);
  });
});
