import { describe, expect, it } from "vitest";
import { pedidoRepetido, podeDecidirPedido } from "@/dominio/folgas";

// Tarefa 18 (specs/004-pedir-folga/tasks.md, 18.1 e 18.3).

describe("pedidoRepetido (RN9, D-08)", () => {
  const folga = (data, status) => ({ data, status });

  it("com pedido PENDENTE na data: repetido", () => {
    expect(pedidoRepetido([folga("2026-02-10", "PENDENTE")], "2026-02-10")).toBe(true);
  });

  it("com folga APROVADA na data: repetido", () => {
    expect(pedidoRepetido([folga("2026-02-10", "APROVADA")], "2026-02-10")).toBe(true);
  });

  it("com folga só RECUSADA na data: não é repetido (a dúvida 2 da spec segue aberta)", () => {
    expect(pedidoRepetido([folga("2026-02-10", "RECUSADA")], "2026-02-10")).toBe(false);
  });

  it("com folgas só em outras datas: não é repetido", () => {
    expect(
      pedidoRepetido([folga("2026-02-09", "PENDENTE"), folga("2026-02-11", "APROVADA")], "2026-02-10"),
    ).toBe(false);
    expect(pedidoRepetido([], "2026-02-10")).toBe(false);
  });
});

describe("podeDecidirPedido (RN10)", () => {
  it.each([
    ["PENDENTE", true],
    ["APROVADA", false],
    ["RECUSADA", false],
  ])("status %s: %s", (status, esperado) => {
    expect(podeDecidirPedido({ status })).toBe(esperado);
  });
});
