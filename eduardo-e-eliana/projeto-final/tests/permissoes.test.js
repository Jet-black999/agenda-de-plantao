import { describe, expect, it } from "vitest";
import { pode } from "@/lib/permissoes";

// Tarefa 10 do plano: pode(usuario, acao, alvo) segue a tabela de permissões
// do design.md (seção "Permissões") e é checada no servidor (RN14).

const admin = { id: 1, perfil: "ADMIN", unidadeId: null };
const gestorA = { id: 2, perfil: "GESTOR", unidadeId: "A" };
const gestorB = { id: 3, perfil: "GESTOR", unidadeId: "B" };
const anaA = { id: 4, perfil: "FUNCIONARIO", unidadeId: "A" };
const brunoA = { id: 5, perfil: "FUNCIONARIO", unidadeId: "A" };
const carlaB = { id: 6, perfil: "FUNCIONARIO", unidadeId: "B" };
const outroGestorA = { id: 7, perfil: "GESTOR", unidadeId: "A" };

const unidadeA = { unidadeId: "A" };
const unidadeB = { unidadeId: "B" };

describe("pode", () => {
  describe("escala", () => {
    it("o funcionário consulta a escala da própria unidade, mas não gera (3.1)", () => {
      expect(pode(anaA, "CONSULTAR_ESCALA", unidadeA)).toBe(true);
      expect(pode(anaA, "GERAR_ESCALA", unidadeA)).toBe(false);
    });

    it("o funcionário não consulta a escala de outra unidade", () => {
      expect(pode(anaA, "CONSULTAR_ESCALA", unidadeB)).toBe(false);
    });

    it("o gestor gera e consulta a escala da própria unidade", () => {
      expect(pode(gestorA, "GERAR_ESCALA", unidadeA)).toBe(true);
      expect(pode(gestorA, "CONSULTAR_ESCALA", unidadeA)).toBe(true);
    });

    it("o gestor não gera nem consulta a escala de outra unidade (3.5)", () => {
      expect(pode(gestorA, "GERAR_ESCALA", unidadeB)).toBe(false);
      expect(pode(gestorA, "CONSULTAR_ESCALA", unidadeB)).toBe(false);
    });

    it("o administrador gera e consulta a escala de qualquer unidade (3.4)", () => {
      for (const unidade of [unidadeA, unidadeB]) {
        expect(pode(admin, "GERAR_ESCALA", unidade)).toBe(true);
        expect(pode(admin, "CONSULTAR_ESCALA", unidade)).toBe(true);
      }
    });
  });

  describe("cadastros", () => {
    it("o funcionário não cadastra nada (3.1)", () => {
      expect(pode(anaA, "CADASTRAR_FUNCIONARIOS_E_FOLGAS", unidadeA)).toBe(false);
      expect(pode(anaA, "CADASTRAR_UNIDADES_E_GESTORES")).toBe(false);
    });

    it("o gestor cadastra funcionários e folgas só da própria unidade (3.2)", () => {
      expect(pode(gestorA, "CADASTRAR_FUNCIONARIOS_E_FOLGAS", unidadeA)).toBe(true);
      expect(pode(gestorA, "CADASTRAR_FUNCIONARIOS_E_FOLGAS", unidadeB)).toBe(false);
    });

    it("o gestor não cadastra unidades nem gestores", () => {
      expect(pode(gestorA, "CADASTRAR_UNIDADES_E_GESTORES")).toBe(false);
    });

    it("o administrador cadastra unidades e gestores (3.3)", () => {
      expect(pode(admin, "CADASTRAR_UNIDADES_E_GESTORES")).toBe(true);
    });

    it("o administrador não cadastra funcionários nem folgas (tabela de permissões)", () => {
      expect(pode(admin, "CADASTRAR_FUNCIONARIOS_E_FOLGAS", unidadeA)).toBe(false);
    });
  });

  describe("folgas", () => {
    it("só o funcionário pede folga (RN9)", () => {
      expect(pode(anaA, "PEDIR_FOLGA")).toBe(true);
      expect(pode(gestorA, "PEDIR_FOLGA")).toBe(false);
      expect(pode(admin, "PEDIR_FOLGA")).toBe(false);
    });

    it("o gestor aprova ou recusa pedidos só da própria unidade (RN10, 3.2)", () => {
      expect(pode(gestorA, "DECIDIR_FOLGA", unidadeA)).toBe(true);
      expect(pode(gestorA, "DECIDIR_FOLGA", unidadeB)).toBe(false);
    });

    it("o funcionário e o administrador não aprovam nem recusam pedidos (RN10)", () => {
      expect(pode(anaA, "DECIDIR_FOLGA", unidadeA)).toBe(false);
      expect(pode(admin, "DECIDIR_FOLGA", unidadeA)).toBe(false);
    });
  });

  describe("dados pessoais (CPF, e-mail e telefone)", () => {
    it("o gestor vê os dados dos funcionários da própria unidade, e não os de outra (5.3)", () => {
      expect(pode(gestorA, "VER_DADOS_PESSOAIS", brunoA)).toBe(true);
      expect(pode(gestorA, "VER_DADOS_PESSOAIS", carlaB)).toBe(false);
    });

    it("o gestor não vê os dados de outro gestor, nem da mesma unidade (tabela de permissões)", () => {
      expect(pode(gestorA, "VER_DADOS_PESSOAIS", outroGestorA)).toBe(false);
      expect(pode(gestorA, "VER_DADOS_PESSOAIS", gestorB)).toBe(false);
    });

    it("o funcionário não vê os dados pessoais dos colegas (5.4)", () => {
      expect(pode(anaA, "VER_DADOS_PESSOAIS", brunoA)).toBe(false);
      expect(pode(anaA, "VER_DADOS_PESSOAIS", carlaB)).toBe(false);
    });

    it("todo usuário vê os próprios dados (5.5)", () => {
      for (const usuario of [admin, gestorA, anaA]) {
        expect(pode(usuario, "VER_PROPRIOS_DADOS")).toBe(true);
      }
    });

    it("o administrador vê os dados de qualquer usuário (5.6)", () => {
      for (const alvo of [brunoA, carlaB, gestorB]) {
        expect(pode(admin, "VER_DADOS_PESSOAIS", alvo)).toBe(true);
      }
    });
  });

  it("ação desconhecida é recusada para qualquer perfil (RN14)", () => {
    for (const usuario of [admin, gestorA, anaA]) {
      expect(pode(usuario, "APAGAR_TUDO", unidadeA)).toBe(false);
    }
  });

  it("nomes herdados de objetos JavaScript não viram ação permitida (RN14)", () => {
    for (const acao of ["constructor", "toString", "__proto__", "hasOwnProperty"]) {
      expect(pode(admin, acao, unidadeA)).toBe(false);
    }
  });
});
