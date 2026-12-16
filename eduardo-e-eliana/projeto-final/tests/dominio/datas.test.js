import { describe, expect, it } from "vitest";
import { diasDoMes, hojeEmBrasilia, somarDias } from "@/dominio/datas";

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
