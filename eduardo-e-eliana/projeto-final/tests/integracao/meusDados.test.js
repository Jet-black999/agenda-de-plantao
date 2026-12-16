import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { semear } from "../../prisma/dadosIniciais.js";
import { buscarMeusDados } from "@/lib/usuarios";
import { criarBancoDeTeste } from "./bancoDeTeste.js";

// Tarefa 17 do plano: cada usuário vê os próprios dados (5.5).

let banco;
let db;
const sessao = async (login) => {
  const u = await db.usuario.findUnique({ where: { login } });
  return { id: u.id, nome: u.nome, perfil: u.perfil, unidadeId: u.unidadeId };
};

beforeAll(async () => {
  banco = await criarBancoDeTeste();
  db = banco.db;
  await semear(db);
});

afterAll(async () => {
  await banco.apagar();
});

describe("buscarMeusDados", () => {
  it("o funcionário vê o próprio nome, CPF, e-mail e telefone (5.5)", async () => {
    const dados = await buscarMeusDados(db, await sessao("ana.souza"));
    expect(dados).toEqual({
      nome: "Ana Souza",
      cpf: "12347975773",
      email: "ana.souza@exemplo.com",
      telefone: "11990000004",
      login: "ana.souza",
      perfil: "FUNCIONARIO",
      unidade: "Unidade Centro",
    });
  });

  it("o administrador, sem unidade, também vê os próprios dados", async () => {
    const dados = await buscarMeusDados(db, await sessao("admin"));
    expect(dados).toMatchObject({ nome: "Administração Geral", perfil: "ADMIN", unidade: null });
  });

  it("devolve só os dados do usuário da sessão, nunca o hash da senha", async () => {
    const dados = await buscarMeusDados(db, await sessao("marina.rocha"));
    expect(dados.nome).toBe("Marina Rocha");
    expect(dados).not.toHaveProperty("senhaHash");
  });
});
