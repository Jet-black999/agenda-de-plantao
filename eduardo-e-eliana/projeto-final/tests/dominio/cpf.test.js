import { describe, expect, it } from "vitest";
import { cpfValido, somenteDigitos } from "@/dominio/cpf";

// Tarefa 9 do plano: o CPF tem 11 dígitos e dois dígitos verificadores
// válidos; sequências de dígitos iguais são inválidas (RN13, critério 5.1).
//
// Contas à mão (pesos 10 a 2 no primeiro dígito, 11 a 2 no segundo;
// dígito = (soma × 10) mod 11, e 10 vira 0):
// - 529.982.247-25: soma 1 = 295, 2950 mod 11 = 2; soma 2 = 347, 3470 mod 11 = 5.
// - 111.444.777-35: soma 1 = 162, 1620 mod 11 = 3; soma 2 = 204, 2040 mod 11 = 5.
// - 000.000.006-04: soma 1 = 12, 120 mod 11 = 10, vira 0; soma 2 = 18, 180 mod 11 = 4.

describe("cpfValido", () => {
  it("aceita um CPF válido sem pontuação", () => {
    expect(cpfValido("52998224725")).toBe(true);
  });

  it("aceita o mesmo CPF com pontuação", () => {
    expect(cpfValido("529.982.247-25")).toBe(true);
  });

  it("aceita outro CPF válido", () => {
    expect(cpfValido("111.444.777-35")).toBe(true);
  });

  it("quando o resto é 10, o dígito verificador é 0", () => {
    expect(cpfValido("000.000.006-04")).toBe(true);
    expect(cpfValido("000.000.006-14")).toBe(false);
  });

  it("recusa o CPF com o primeiro dígito verificador trocado", () => {
    expect(cpfValido("529.982.247-35")).toBe(false);
  });

  it("recusa o CPF com o segundo dígito verificador trocado", () => {
    expect(cpfValido("529.982.247-26")).toBe(false);
  });

  it("recusa CPF com todos os dígitos iguais", () => {
    expect(cpfValido("111.111.111-11")).toBe(false);
    expect(cpfValido("00000000000")).toBe(false);
  });

  it("recusa CPF com menos ou mais de 11 dígitos", () => {
    expect(cpfValido("5299822472")).toBe(false);
    expect(cpfValido("529982247250")).toBe(false);
  });

  it.each([undefined, null, "", "abc.def.ghi-jk"])("recusa entrada vazia ou sem dígitos (%j)", (cpf) => {
    expect(cpfValido(cpf)).toBe(false);
  });
});

describe("somenteDigitos", () => {
  it("tira pontos, traço e espaços, para guardar o CPF só com dígitos", () => {
    expect(somenteDigitos(" 529.982.247-25 ")).toBe("52998224725");
  });
});
