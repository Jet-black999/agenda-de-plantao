import { afterAll, beforeAll, describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";
import { cpfValido } from "@/dominio/cpf";
import { SENHA_DO_SEED, semear } from "../../prisma/dadosIniciais.js";
import { gerarEscala } from "@/dominio/gerarEscala";
import { criarBancoDeTeste } from "./bancoDeTeste.js";

// Tarefa 11 do plano: seed com 1 admin, 2 unidades, 1 gestor por unidade e
// 12 funcionários na primeira unidade.

let banco;
let db;

beforeAll(async () => {
  banco = await criarBancoDeTeste();
  db = banco.db;
  await semear(db);
});

afterAll(async () => {
  await banco.apagar();
});

const contarPerfil = (perfil, extra = {}) =>
  db.usuario.count({ where: { perfil, ...extra } });

describe("seed", () => {
  it("cria 2 unidades", async () => {
    expect(await db.unidade.count()).toBe(2);
  });

  it("cria 1 administrador, sem unidade", async () => {
    expect(await contarPerfil("ADMIN")).toBe(1);
    expect(await contarPerfil("ADMIN", { unidadeId: null })).toBe(1);
  });

  it("cria 1 gestor em cada unidade", async () => {
    const unidades = await db.unidade.findMany({ orderBy: { id: "asc" } });
    for (const unidade of unidades) {
      expect(await contarPerfil("GESTOR", { unidadeId: unidade.id })).toBe(1);
    }
  });

  it("cria 12 funcionários ativos na primeira unidade e nenhum na segunda", async () => {
    const [primeira, segunda] = await db.unidade.findMany({ orderBy: { id: "asc" } });
    expect(await contarPerfil("FUNCIONARIO", { unidadeId: primeira.id, ativo: true })).toBe(12);
    expect(await contarPerfil("FUNCIONARIO", { unidadeId: segunda.id })).toBe(0);
  });

  it("todo usuário tem CPF de 11 dígitos, e-mail e telefone (RN13)", async () => {
    const usuarios = await db.usuario.findMany();
    expect(usuarios).toHaveLength(15);
    for (const usuario of usuarios) {
      expect(usuario.cpf).toMatch(/^\d{11}$/);
      expect(usuario.email).toMatch(/^[^@\s]+@[^@\s]+$/);
      expect(usuario.telefone).toMatch(/^\d{10,11}$/);
    }
  });

  it("todos os CPFs do seed são válidos e diferentes (RN13, 5.1)", async () => {
    const usuarios = await db.usuario.findMany({ select: { cpf: true } });
    const invalidos = usuarios.map((u) => u.cpf).filter((cpf) => !cpfValido(cpf));
    expect(invalidos).toEqual([]);
    expect(new Set(usuarios.map((u) => u.cpf)).size).toBe(usuarios.length);
  });

  it("guarda a senha só como hash bcrypt, que confere com a senha do seed", async () => {
    const admin = await db.usuario.findFirst({ where: { perfil: "ADMIN" } });
    expect(admin.senhaHash).not.toBe(SENHA_DO_SEED);
    expect(admin.senhaHash).toMatch(/^\$2[aby]\$/);
    expect(await bcrypt.compare(SENHA_DO_SEED, admin.senhaHash)).toBe(true);
  });

  it("rodar de novo não duplica nada", async () => {
    await semear(db);
    expect(await db.unidade.count()).toBe(2);
    expect(await db.usuario.count()).toBe(15);
  });

  it("os 12 funcionários bastam para cobrir janeiro de 2026 sem vagas livres (1.1)", async () => {
    const [primeira] = await db.unidade.findMany({ orderBy: { id: "asc" } });
    const funcionarios = await db.usuario.findMany({
      where: { unidadeId: primeira.id, perfil: "FUNCIONARIO" },
      select: { id: true, ativo: true },
    });
    const { plantoes } = gerarEscala({ ano: 2026, mes: 1, funcionarios, folgasAprovadas: [] });
    expect(plantoes.filter((p) => p.status === "LIVRE")).toHaveLength(0);
  });
});
