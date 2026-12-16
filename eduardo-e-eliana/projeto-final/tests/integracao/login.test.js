import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SENHA_DO_SEED, semear } from "../../prisma/dadosIniciais.js";
import { verificarCredenciais } from "@/lib/sessao";
import { criarBancoDeTeste } from "./bancoDeTeste.js";

// Tarefa 12 do plano: login por usuário e senha, conferindo o hash bcrypt.
// Os erros seguem o protótipo (Main.dc.html, entrar()): campos vazios, usuário
// ou senha incorretos, e cadastro desativado (só depois da senha certa).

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

describe("verificarCredenciais", () => {
  it("com a senha certa, entra e recebe só id, nome, perfil e unidade", async () => {
    const ana = await db.usuario.findUnique({ where: { login: "ana.souza" } });
    const resultado = await verificarCredenciais(db, "ana.souza", SENHA_DO_SEED);
    expect(resultado).toEqual({
      usuario: { id: ana.id, nome: "Ana Souza", perfil: "FUNCIONARIO", unidadeId: ana.unidadeId },
    });
  });

  it("o usuário não diferencia maiúsculas e ignora espaços nas pontas", async () => {
    const resultado = await verificarCredenciais(db, "  Ana.Souza ", SENHA_DO_SEED);
    expect(resultado.usuario?.nome).toBe("Ana Souza");
  });

  it("com a senha errada, não entra", async () => {
    expect(await verificarCredenciais(db, "ana.souza", "senha-errada")).toEqual({
      erro: "INCORRETO",
    });
  });

  it("com um login que não existe, não entra", async () => {
    expect(await verificarCredenciais(db, "ninguem", SENHA_DO_SEED)).toEqual({
      erro: "INCORRETO",
    });
  });

  it("com login ou senha vazios, não entra", async () => {
    expect(await verificarCredenciais(db, "  ", SENHA_DO_SEED)).toEqual({ erro: "VAZIO" });
    expect(await verificarCredenciais(db, "ana.souza", "")).toEqual({ erro: "VAZIO" });
  });

  it("o usuário desativado não entra, mesmo com a senha certa", async () => {
    await db.usuario.update({ where: { login: "bruno.azevedo" }, data: { ativo: false } });
    expect(await verificarCredenciais(db, "bruno.azevedo", SENHA_DO_SEED)).toEqual({
      erro: "DESATIVADO",
    });
  });

  it("com a senha errada, o desativado recebe o mesmo erro de qualquer um", async () => {
    expect(await verificarCredenciais(db, "bruno.azevedo", "senha-errada")).toEqual({
      erro: "INCORRETO",
    });
  });

  it("o banco guarda o hash, que é diferente da senha", async () => {
    const ana = await db.usuario.findUnique({ where: { login: "ana.souza" } });
    expect(ana.senhaHash).not.toBe(SENHA_DO_SEED);
    expect(ana.senhaHash).not.toContain(SENHA_DO_SEED);
  });
});
