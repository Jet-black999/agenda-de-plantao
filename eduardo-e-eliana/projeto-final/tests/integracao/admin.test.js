import { afterEach, beforeEach, describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";
import { semear } from "../../prisma/dadosIniciais.js";
import {
  alternarAtivo,
  buscarPessoaParaEditar,
  excluirUnidade,
  listarPessoas,
  listarUnidades,
  salvarPessoa,
  salvarUnidade,
} from "@/lib/cadastros";
import { gerarEGravarEscala } from "@/lib/escala";
import { verificarCredenciais } from "@/lib/sessao";
import { criarBancoDeTeste } from "./bancoDeTeste.js";

// Tarefa 15 do plano: o administrador cadastra unidades e gestores (3.3), com
// CPF validado e único (5.1, 5.2), e vê os dados de qualquer usuário (5.6).

let banco;
let db;
let centro;
let norte;
let admin;
let gestorCentro;
let ana;

const sessao = (u) => ({ id: u.id, nome: u.nome, perfil: u.perfil, unidadeId: u.unidadeId });

beforeEach(async () => {
  banco = await criarBancoDeTeste();
  db = banco.db;
  await semear(db);
  [centro, norte] = await db.unidade.findMany({ orderBy: { id: "asc" } });
  const porLogin = async (login) => sessao(await db.usuario.findUnique({ where: { login } }));
  admin = await porLogin("admin");
  gestorCentro = await porLogin("marina.rocha");
  ana = await porLogin("ana.souza");
});

afterEach(async () => {
  await banco.apagar();
});

describe("unidades", () => {
  it("o administrador cria uma unidade", async () => {
    const resultado = await salvarUnidade(db, admin, { nome: "  Unidade Sul " });
    expect(resultado).toEqual({ ok: true, mensagem: "Unidade Unidade Sul criada. Agora cadastre o gestor dela." });
    expect(await db.unidade.count({ where: { nome: "Unidade Sul" } })).toBe(1);
  });

  it("nome vazio ou repetido (sem diferenciar maiúsculas) é recusado", async () => {
    expect(await salvarUnidade(db, admin, { nome: " " })).toEqual({
      erros: { nome: "Informe o nome da unidade." },
    });
    expect(await salvarUnidade(db, admin, { nome: "unidade centro" })).toEqual({
      erros: { nome: "Já existe uma unidade com esse nome." },
    });
  });

  it("o administrador renomeia uma unidade, e o próprio nome não conta como repetido", async () => {
    expect(await salvarUnidade(db, admin, { id: norte.id, nome: "Unidade Norte" })).toMatchObject({ ok: true });
    expect(await salvarUnidade(db, admin, { id: norte.id, nome: "Unidade Leste" })).toEqual({
      ok: true,
      mensagem: "Unidade renomeada para Unidade Leste.",
    });
  });

  it("gestor e funcionário não cadastram unidades (3.3)", async () => {
    for (const quem of [gestorCentro, ana]) {
      expect(await salvarUnidade(db, quem, { nome: "Unidade Sul" })).toEqual({
        erro: "Só o administrador cadastra unidades e gestores.",
      });
    }
    expect(await db.unidade.count()).toBe(2);
  });

  describe("excluir (RN15)", () => {
    it("recusa a unidade com usuários, dizendo quantos", async () => {
      // Centro: 1 gestora e 12 funcionários.
      expect(await excluirUnidade(db, admin, centro.id)).toEqual({
        erro: "Não é possível excluir Unidade Centro: ela tem 13 usuários. Só unidades sem usuários e sem escalas podem ser excluídas.",
      });
    });

    it("recusa a unidade com usuários e escalas", async () => {
      await gerarEGravarEscala(db, admin, { unidadeId: norte.id, ano: 2026, mes: 1 });
      expect(await excluirUnidade(db, admin, norte.id)).toEqual({
        erro: "Não é possível excluir Unidade Norte: ela tem 1 usuário e 1 escala. Só unidades sem usuários e sem escalas podem ser excluídas.",
      });
    });

    it("exclui a unidade vazia", async () => {
      const sul = await db.unidade.create({ data: { nome: "Unidade Sul" } });
      expect(await excluirUnidade(db, admin, sul.id)).toEqual({ ok: true, mensagem: "Unidade Unidade Sul excluída." });
      expect(await db.unidade.count()).toBe(2);
    });

    it("o gestor não exclui unidades", async () => {
      const sul = await db.unidade.create({ data: { nome: "Unidade Sul" } });
      expect((await excluirUnidade(db, gestorCentro, sul.id)).erro).toBe("Só o administrador cadastra unidades e gestores.");
      expect(await db.unidade.count()).toBe(3);
    });
  });

  it("lista as unidades com funcionários ativos, gestores e escalas", async () => {
    await gerarEGravarEscala(db, admin, { unidadeId: centro.id, ano: 2026, mes: 1 });
    expect((await listarUnidades(db, admin)).unidades).toEqual([
      { id: centro.id, nome: "Unidade Centro", funcionariosAtivos: 12, gestores: ["Marina Rocha"], escalas: 1 },
      { id: norte.id, nome: "Unidade Norte", funcionariosAtivos: 0, gestores: ["Otávio Pires"], escalas: 0 },
    ]);
    expect((await listarUnidades(db, gestorCentro)).erro).toBe("Só o administrador cadastra unidades e gestores.");
  });
});

describe("gestores", () => {
  const novoGestor = (extra = {}) => ({
    perfil: "GESTOR",
    unidadeId: norte.id,
    nome: "Paula Moreira",
    cpf: "529.982.247-25",
    email: "Paula.Moreira@exemplo.com",
    telefone: "(11) 98765-4321",
    login: "Paula.Moreira",
    senha: "segredo1",
    ...extra,
  });

  it("o administrador cadastra um gestor, que já consegue entrar (3.3)", async () => {
    const resultado = await salvarPessoa(db, admin, novoGestor());
    expect(resultado).toEqual({
      ok: true,
      mensagem: "Cadastro de Paula Moreira criado. O acesso é pelo usuário “paula.moreira”.",
    });
    const paula = await db.usuario.findUnique({ where: { login: "paula.moreira" } });
    expect(paula).toMatchObject({
      perfil: "GESTOR", unidadeId: norte.id, cpf: "52998224725", email: "paula.moreira@exemplo.com",
      telefone: "11987654321", ativo: true,
    });
    expect(await bcrypt.compare("segredo1", paula.senhaHash)).toBe(true);
    expect((await verificarCredenciais(db, "paula.moreira", "segredo1")).usuario.nome).toBe("Paula Moreira");
  });

  it("CPF inválido não é salvo, e a mensagem é 'CPF inválido' (5.1)", async () => {
    expect(await salvarPessoa(db, admin, novoGestor({ cpf: "529.982.247-26" }))).toEqual({
      erros: { cpf: "CPF inválido" },
    });
    expect(await db.usuario.count()).toBe(15);
  });

  it("sem unidade, ou com unidade que não existe, não é salvo", async () => {
    for (const unidadeId of [undefined, 999]) {
      expect(await salvarPessoa(db, admin, novoGestor({ unidadeId }))).toEqual({
        erros: { unidade: "Escolha a unidade do gestor." },
      });
    }
  });

  describe("CPF, e-mail e login já cadastrados (5.2)", () => {
    it("diz qual dado já está cadastrado", async () => {
      // 12347975773 é o CPF da Ana Souza no seed.
      const resultado = await salvarPessoa(
        db,
        admin,
        novoGestor({ cpf: "123.479.757-73", email: "ana.souza@exemplo.com", login: "ana.souza" }),
      );
      expect(resultado).toEqual({
        erros: {
          cpf: "Este CPF já está cadastrado.",
          email: "Este e-mail já está cadastrado.",
          login: "Este usuário de acesso já existe.",
        },
      });
      expect(await db.usuario.count()).toBe(15);
    });

    it("um CPF de cadastro desativado também conta, e a mensagem sugere reativar (D1)", async () => {
      await db.usuario.update({ where: { login: "ana.souza" }, data: { ativo: false } });
      const resultado = await salvarPessoa(db, admin, novoGestor({ cpf: "123.479.757-73" }));
      expect(resultado).toEqual({
        erros: {
          cpf: "Este CPF já está cadastrado (cadastro desativado de Ana Souza). Reative esse cadastro em vez de criar outro.",
        },
      });
    });
  });

  it("o administrador edita um gestor sem trocar a senha", async () => {
    const otavio = await db.usuario.findUnique({ where: { login: "otavio.pires" } });
    const resultado = await salvarPessoa(db, admin, {
      id: otavio.id,
      nome: "Otávio Pires",
      cpf: otavio.cpf,
      email: otavio.email,
      telefone: "1134567890",
      login: otavio.login,
      unidadeId: centro.id,
    });
    expect(resultado).toEqual({ ok: true, mensagem: "Cadastro de Otávio Pires atualizado." });
    const depois = await db.usuario.findUnique({ where: { id: otavio.id } });
    expect(depois).toMatchObject({ telefone: "1134567890", unidadeId: centro.id, perfil: "GESTOR" });
    expect(depois.senhaHash).toBe(otavio.senhaHash);
  });

  it("na edição, o CPF de outra pessoa é recusado", async () => {
    const otavio = await db.usuario.findUnique({ where: { login: "otavio.pires" } });
    const resultado = await salvarPessoa(db, admin, {
      id: otavio.id, nome: otavio.nome, cpf: "12347975773", email: otavio.email,
      telefone: otavio.telefone, login: otavio.login, unidadeId: otavio.unidadeId,
    });
    expect(resultado.erros).toEqual({ cpf: "Este CPF já está cadastrado." });
  });

  it("o administrador desativa e reativa um gestor; desativado, ele não entra", async () => {
    const otavio = await db.usuario.findUnique({ where: { login: "otavio.pires" } });
    expect(await alternarAtivo(db, admin, otavio.id)).toEqual({
      ok: true,
      mensagem: "Cadastro de Otávio Pires desativado. As escalas já geradas não mudam; para tirar a pessoa de um mês já gerado, gere esse mês de novo.",
    });
    expect((await verificarCredenciais(db, "otavio.pires", "plantao123")).erro).toBe("DESATIVADO");
    expect((await alternarAtivo(db, admin, otavio.id)).mensagem).toBe(
      "Cadastro de Otávio Pires reativado. A pessoa entra nas próximas escalas geradas.",
    );
  });

  describe("permissões no servidor (3.3, RN14)", () => {
    it("o gestor não cadastra gestores", async () => {
      expect(await salvarPessoa(db, gestorCentro, novoGestor({ unidadeId: centro.id }))).toEqual({
        erro: "Você não pode salvar esse cadastro.",
      });
      expect(await db.usuario.count()).toBe(15);
    });

    it("o gestor não desativa outro gestor", async () => {
      const otavio = await db.usuario.findUnique({ where: { login: "otavio.pires" } });
      expect((await alternarAtivo(db, gestorCentro, otavio.id)).erro).toBe("Você não pode alterar esse cadastro.");
    });

    it("o administrador não cadastra funcionários (tabela de permissões)", async () => {
      expect(await salvarPessoa(db, admin, novoGestor({ perfil: "FUNCIONARIO", unidadeId: centro.id }))).toEqual({
        erro: "Você não pode salvar esse cadastro.",
      });
    });

    it("ninguém desativa o administrador por aqui", async () => {
      expect((await alternarAtivo(db, admin, admin.id)).erro).toBe("Você não pode alterar esse cadastro.");
    });
  });
});

describe("listarPessoas", () => {
  it("o administrador vê CPF, e-mail e telefone de qualquer usuário (5.6)", async () => {
    const { pessoas } = await listarPessoas(db, admin);
    expect(pessoas).toHaveLength(15);
    expect(pessoas.find((p) => p.nome === "Ana Souza")).toMatchObject({
      perfil: "FUNCIONARIO", unidade: "Unidade Centro", cpf: "12347975773",
      email: "ana.souza@exemplo.com", telefone: "11990000004", ativo: true,
    });
    expect(pessoas.every((p) => !("senhaHash" in p))).toBe(true);
  });
});

describe("buscarPessoaParaEditar", () => {
  it("o administrador abre o cadastro de um gestor, sem o hash da senha", async () => {
    const otavio = await db.usuario.findUnique({ where: { login: "otavio.pires" } });
    const pessoa = await buscarPessoaParaEditar(db, admin, otavio.id);
    expect(pessoa).toMatchObject({ id: otavio.id, perfil: "GESTOR", cpf: otavio.cpf, unidadeId: norte.id });
    expect(pessoa).not.toHaveProperty("senhaHash");
  });

  it("não abre o que a pessoa não pode editar, nem id que não existe", async () => {
    const otavio = await db.usuario.findUnique({ where: { login: "otavio.pires" } });
    expect(await buscarPessoaParaEditar(db, gestorCentro, otavio.id)).toBeNull();
    expect(await buscarPessoaParaEditar(db, admin, ana.id)).toBeNull();
    expect(await buscarPessoaParaEditar(db, admin, admin.id)).toBeNull();
    expect(await buscarPessoaParaEditar(db, admin, 9999)).toBeNull();
    expect(await buscarPessoaParaEditar(db, admin, "abc")).toBeNull();
  });
});
