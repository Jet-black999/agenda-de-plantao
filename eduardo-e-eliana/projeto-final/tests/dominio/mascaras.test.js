import { describe, expect, it } from "vitest";
import { mascaraCpf, mascaraTelefone } from "@/dominio/mascaras";

// Tarefa 17: o CPF e o telefone guardados só com dígitos aparecem formatados
// em "Meus dados", como no protótipo (mascaraCPF e mascaraTel).

describe("mascaraCpf", () => {
  it("formata os 11 dígitos como 000.000.000-00", () => {
    expect(mascaraCpf("52998224725")).toBe("529.982.247-25");
  });
});

describe("mascaraTelefone", () => {
  it("celular com DDD (11 dígitos): (11) 99000-0001", () => {
    expect(mascaraTelefone("11990000001")).toBe("(11) 99000-0001");
  });

  it("fixo com DDD (10 dígitos): (11) 3456-7890", () => {
    expect(mascaraTelefone("1134567890")).toBe("(11) 3456-7890");
  });

  it("fora desses tamanhos, devolve como está", () => {
    expect(mascaraTelefone("123")).toBe("123");
  });
});
