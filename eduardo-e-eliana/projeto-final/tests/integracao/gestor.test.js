import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { semear } from "../../prisma/dadosIniciais.js";
import { alternarAtivo, buscarPessoaParaEditar, listarPessoas, salvarPessoa } from "@/lib/cadastros";
import { gerarEGravarEscala } from "@/lib/escala";
import { cadastrarFolga, listarFolgasDaUnidade } from "@/lib/folgas";
import { verificarCredenciais } from "@/lib/sessao";
import { contarLivres, violacoes } from "../dominio/regras.js";
import { criarBancoDeTeste } from "./bancoDeTeste.js";

// Tarefa 16 do plano: o gestor cadastra funcionários da própria unidade
// (3.2, 5.1 a 5.3), recontrata reativando (D1) e cadastra folgas, que já
// entram APROVADAS e ajustam o dia se o mês tem escala (4.5, RN11).

let banco;
let db;
let centro;
let norte;
let admin;
let gestorCentro;
let gestorNorte;
let ana;

const sessao = (u) => ({ id: u.id, nome: u.nome, perfil: u.perfil, unidadeId: u.unidadeId });
const porLogin = async (login) => sessao(await db.usuario.findUnique({ where: { login } }));

beforeEach(async () => {
  banco = await criarBancoDeTeste();
  db = banco.db;
  await semear(db);
  [centro, norte] = await db.unidade.findMany({ orderBy: { id: "asc" } });
  admin = await porLogin("admin");
  gestorCentro = await porLogin("marina.rocha");
  gestorNorte = await porLogin("otavio.pires");
  ana = await porLogin("ana.souza");
});

afterEach(async () => {
  await banco.apagar();
});

const novoFuncionario = (extra = {}) => ({
  perfil: "FUNCIONARIO",
  nome: "Rafael Lopes",
  cpf: "111.444.777-35",
  email: "rafael.lopes@exemplo.com",
  telefone: "(11) 91234-5678",
  login: "rafael.lopes",
  senha: "segredo1",
  ...extra,
});

describe("funcionários (3.2)", () => {
  it("o gestor cadastra um funcionário, que fica na unidade dele e já entra", async () => {
    // Mesmo pedindo outra unidade no formulário, vale a unidade do gestor.
    const resultado = await salvarPessoa(db, gestorCentro, novoFuncionario({ unidadeId: norte.id }));
    expect(resultado).toEqual({
      ok: true,
      mensagem: "Cadastro de Rafael Lopes criado. O acesso é pelo usuário “rafael.lopes”.",
    });
    const rafael = await db.usuario.findUnique({ where: { login: "rafael.lopes" } });
    expect(rafael).toMatchObject({ perfil: "FUNCIONARIO", unidadeId: centro.id, cpf: "11144477735", ativo: true });
    expect((await verificarCredenciais(db, "rafael.lopes", "segredo1")).usuario.perfil).toBe("FUNCIONARIO");
  });

  it("o perfil vem do servidor: o gestor não cria gestor nem administrador", async () => {
    for (const perfil of ["GESTOR", "ADMIN"]) {
      expect(await salvarPessoa(db, gestorCentro, novoFuncionario({ perfil, unidadeId: centro.id }))).toEqual({
        erro: "Você não pode salvar esse cadastro.",
      });
    }
    expect(await db.usuario.count()).toBe(15);
  });

  it("CPF inválido não é salvo (5.1)", async () => {
    expect(await salvarPessoa(db, gestorCentro, novoFuncionario({ cpf: "111.444.777-36" }))).toEqual({
      erros: { cpf: "CPF inválido" },
    });
  });

  it("o gestor edita um funcionário da unidade sem mudar a unidade nem a senha", async () => {
    const bruno = await db.usuario.findUnique({ where: { login: "bruno.azevedo" } });
    const resultado = await salvarPessoa(db, gestorCentro, {
      id: bruno.id, nome: "Bruno Azevedo Lima", cpf: bruno.cpf, email: bruno.email,
      telefone: bruno.telefone, login: bruno.login, unidadeId: norte.id,
    });
    expect(resultado).toEqual({ ok: true, mensagem: "Cadastro de Bruno Azevedo Lima atualizado." });
    expect(await db.usuario.findUnique({ where: { id: bruno.id } })).toMatchObject({
      nome: "Bruno Azevedo Lima", unidadeId: centro.id, senhaHash: bruno.senhaHash,
    });
  });

  it("o gestor de outra unidade não edita, não abre e não desativa o funcionário (3.2)", async () => {
    const bruno = await db.usuario.findUnique({ where: { login: "bruno.azevedo" } });
    expect(await salvarPessoa(db, gestorNorte, { ...novoFuncionario(), id: bruno.id })).toEqual({
      erro: "Você não pode salvar esse cadastro.",
    });
    expect(await buscarPessoaParaEditar(db, gestorNorte, bruno.id)).toBeNull();
    expect((await alternarAtivo(db, gestorNorte, bruno.id)).erro).toBe("Você não pode alterar esse cadastro.");
    expect((await db.usuario.findUnique({ where: { id: bruno.id } })).ativo).toBe(true);
  });

  it("o funcionário não cadastra ninguém", async () => {
    expect((await salvarPessoa(db, ana, novoFuncionario())).erro).toBe("Você não pode salvar esse cadastro.");
    expect((await listarPessoas(db, ana)).erro).toBe("Você não pode ver esses cadastros.");
  });

  it("o gestor vê só os funcionários da unidade, com CPF e contato (5.3)", async () => {
    const { pessoas } = await listarPessoas(db, gestorCentro);
    expect(pessoas).toHaveLength(12);
    expect(pessoas.every((p) => p.perfil === "FUNCIONARIO" && p.unidadeId === centro.id)).toBe(true);
    expect(pessoas.find((p) => p.nome === "Ana Souza")).toMatchObject({ cpf: "12347975773", telefone: "11990000004" });
    expect((await listarPessoas(db, gestorNorte)).pessoas).toEqual([]);
  });

  describe("recontratar é reativar o cadastro antigo (D1)", () => {
    it("o CPF de um funcionário desativado da unidade sugere reativar", async () => {
      await db.usuario.update({ where: { login: "bruno.azevedo" }, data: { ativo: false } });
      const bruno = await db.usuario.findUnique({ where: { login: "bruno.azevedo" } });
      expect(await salvarPessoa(db, gestorCentro, novoFuncionario({ cpf: bruno.cpf }))).toEqual({
        erros: {
          cpf: "Este CPF já está cadastrado (cadastro desativado de Bruno Azevedo). Reative esse cadastro em vez de criar outro.",
        },
      });
      expect(await alternarAtivo(db, gestorCentro, bruno.id)).toEqual({
        ok: true,
        mensagem: "Cadastro de Bruno Azevedo reativado. A pessoa entra nas próximas escalas geradas.",
      });
    });

    it("para o gestor de outra unidade, o CPF só aparece como já cadastrado, sem o nome", async () => {
      await db.usuario.update({ where: { login: "bruno.azevedo" }, data: { ativo: false } });
      const bruno = await db.usuario.findUnique({ where: { login: "bruno.azevedo" } });
      expect(await salvarPessoa(db, gestorNorte, novoFuncionario({ cpf: bruno.cpf }))).toEqual({
        erros: { cpf: "Este CPF já está cadastrado." },
      });
    });
  });
});

describe("folgas cadastradas pelo gestor", () => {
  const idDe = async (login) => (await db.usuario.findUnique({ where: { login } })).id;
  const folgas = () => db.folga.findMany({ select: { usuarioId: true, data: true, origem: true, status: true } });

  it("sem escala no mês, a folga é só gravada como APROVADA", async () => {
    const bruno = await idDe("bruno.azevedo");
    expect(await cadastrarFolga(db, gestorCentro, { funcionarioId: bruno, data: "2026-03-10" })).toEqual({
      ok: true,
      mensagem: "Folga de Bruno Azevedo cadastrada para 10/03/2026. A folga vale na próxima geração da escala de março.",
    });
    expect(await folgas()).toEqual([
      { usuarioId: bruno, data: "2026-03-10", origem: "CADASTRADA_GESTOR", status: "APROVADA" },
    ]);
  });

  it("a folga entra na geração seguinte: o funcionário não fica escalado no dia (RN3)", async () => {
    const bruno = await idDe("bruno.azevedo");
    await cadastrarFolga(db, gestorCentro, { funcionarioId: bruno, data: "2026-03-10" });
    await gerarEGravarEscala(db, gestorCentro, { unidadeId: centro.id, ano: 2026, mes: 3 });
    const noDia = await db.plantao.count({ where: { usuarioId: bruno, data: "2026-03-10" } });
    expect(noDia).toBe(0);
  });

  describe("com a escala do mês já gerada (4.5, RN11)", () => {
    // Seed: os 12 funcionários do Centro, na ordem do cadastro, são os ids 1 a
    // 12 do exemplo calculado na tarefa 7. Em 20/01, a primeira vaga da manhã
    // é do 10º (Isabela Ramos), e quem entra é o 1º (Ana Souza): os livres
    // no dia são o 1º, o 2º e o 3º, empatados, e decide a ordem do cadastro.
    let antes;
    beforeEach(async () => {
      await gerarEGravarEscala(db, gestorCentro, { unidadeId: centro.id, ano: 2026, mes: 1 });
      antes = await db.plantao.findMany({
        orderBy: { id: "asc" },
        select: { data: true, turno: true, usuarioId: true, status: true, motivo: true },
      });
    });

    it("a Isabela sai do dia 20, a Ana entra, e os outros dias ficam iguais", async () => {
      const isabela = await idDe("isabela.ramos");
      const anaId = await idDe("ana.souza");
      const resultado = await cadastrarFolga(db, gestorCentro, { funcionarioId: isabela, data: "2026-01-20" });
      expect(resultado).toEqual({
        ok: true,
        mensagem: "Folga de Isabela Ramos cadastrada para 20/01/2026. Na escala do dia, Ana Souza entrou no lugar de Isabela Ramos.",
      });

      const depois = await db.plantao.findMany({
        orderBy: { id: "asc" },
        select: { data: true, turno: true, usuarioId: true, status: true, motivo: true },
      });
      const trocadas = depois.filter((p, i) => JSON.stringify(p) !== JSON.stringify(antes[i]));
      expect(trocadas).toEqual([
        { data: "2026-01-20", turno: "MANHA", usuarioId: anaId, status: "OCUPADO", motivo: null },
      ]);
      expect(antes.find((p) => p.data === "2026-01-20" && p.usuarioId === isabela)?.turno).toBe("MANHA");

      const folgasAprovadas = [{ funcionarioId: isabela, data: "2026-01-20" }];
      const plantoes = depois.map((p) => ({ ...p, funcionarioId: p.usuarioId }));
      expect(violacoes(plantoes, { ano: 2026, mes: 1, folgasAprovadas })).toEqual([]);
    });

    it("sem substituto, a vaga fica LIVRE com o motivo, e a mensagem avisa", async () => {
      // Com 11 dos 12 já no dia 20 e o 12º de folga, ninguém sobra.
      const noDia = new Set(antes.filter((p) => p.data === "2026-01-20").map((p) => p.usuarioId));
      const todos = await db.usuario.findMany({ where: { perfil: "FUNCIONARIO", unidadeId: centro.id } });
      const livres = todos.filter((u) => !noDia.has(u.id));
      expect(livres).toHaveLength(3);
      for (const u of livres.slice(0, 3)) {
        await db.folga.create({ data: { usuarioId: u.id, data: "2026-01-20", origem: "CADASTRADA_GESTOR", status: "APROVADA" } });
      }
      const isabela = await idDe("isabela.ramos");
      const resultado = await cadastrarFolga(db, gestorCentro, { funcionarioId: isabela, data: "2026-01-20" });
      expect(resultado.mensagem).toBe(
        "Folga de Isabela Ramos cadastrada para 20/01/2026. Ninguém pôde substituir Isabela Ramos, e a vaga ficou livre (funcionários de folga).",
      );
      const vaga = await db.plantao.findFirst({ where: { data: "2026-01-20", turno: "MANHA", usuarioId: null } });
      expect(vaga).toMatchObject({ status: "LIVRE", motivo: "FUNCIONARIOS_DE_FOLGA" });
      const plantoes = (await db.plantao.findMany()).map((p) => ({ ...p, funcionarioId: p.usuarioId }));
      expect(contarLivres(plantoes)).toBe(1);
    });

    it("quem não tem plantão no dia: só a folga é gravada, e a escala não muda", async () => {
      const noDia = new Set(antes.filter((p) => p.data === "2026-01-20").map((p) => p.usuarioId));
      const fora = (await db.usuario.findMany({ where: { perfil: "FUNCIONARIO", unidadeId: centro.id } }))
        .find((u) => !noDia.has(u.id));
      const resultado = await cadastrarFolga(db, gestorCentro, { funcionarioId: fora.id, data: "2026-01-20" });
      expect(resultado.mensagem).toBe(
        `Folga de ${fora.nome} cadastrada para 20/01/2026. A pessoa não tinha plantão nesse dia, e a escala não mudou.`,
      );
      const depois = await db.plantao.findMany({
        orderBy: { id: "asc" },
        select: { data: true, turno: true, usuarioId: true, status: true, motivo: true },
      });
      expect(depois).toEqual(antes);
    });
  });

  describe("recusas, sem gravar nada", () => {
    it("só o gestor da unidade do funcionário cadastra folga (3.2, RN14)", async () => {
      const bruno = await idDe("bruno.azevedo");
      for (const quem of [gestorNorte, admin, ana]) {
        expect(await cadastrarFolga(db, quem, { funcionarioId: bruno, data: "2026-03-10" })).toEqual({
          erro: "Você não pode cadastrar folga para esta pessoa.",
        });
      }
      expect(await db.folga.count()).toBe(0);
    });

    it("não cadastra folga para gestor nem para id que não existe", async () => {
      expect((await cadastrarFolga(db, gestorCentro, { funcionarioId: gestorCentro.id, data: "2026-03-10" })).erro)
        .toBe("Você não pode cadastrar folga para esta pessoa.");
      expect((await cadastrarFolga(db, gestorCentro, { funcionarioId: 9999, data: "2026-03-10" })).erro)
        .toBe("Você não pode cadastrar folga para esta pessoa.");
    });

    it("data inválida", async () => {
      const bruno = await idDe("bruno.azevedo");
      for (const data of ["2026-02-30", "10/03/2026", "", undefined]) {
        expect(await cadastrarFolga(db, gestorCentro, { funcionarioId: bruno, data })).toEqual({
          erro: "Data inválida.",
        });
      }
    });

    it("funcionário desativado", async () => {
      await db.usuario.update({ where: { login: "bruno.azevedo" }, data: { ativo: false } });
      const bruno = await idDe("bruno.azevedo");
      expect(await cadastrarFolga(db, gestorCentro, { funcionarioId: bruno, data: "2026-03-10" })).toEqual({
        erro: "O cadastro de Bruno Azevedo está desativado. Reative-o antes de cadastrar a folga.",
      });
    });

    it("folga aprovada repetida no mesmo dia", async () => {
      const bruno = await idDe("bruno.azevedo");
      await cadastrarFolga(db, gestorCentro, { funcionarioId: bruno, data: "2026-03-10" });
      expect(await cadastrarFolga(db, gestorCentro, { funcionarioId: bruno, data: "2026-03-10" })).toEqual({
        erro: "Bruno Azevedo já tem folga aprovada em 10/03/2026.",
      });
      expect(await db.folga.count()).toBe(1);
    });

    it("com pedido pendente no dia, o gestor decide o pedido em vez de cadastrar outra folga", async () => {
      const bruno = await idDe("bruno.azevedo");
      await db.folga.create({ data: { usuarioId: bruno, data: "2026-03-10", origem: "PEDIDA", status: "PENDENTE" } });
      expect(await cadastrarFolga(db, gestorCentro, { funcionarioId: bruno, data: "2026-03-10" })).toEqual({
        erro: "Bruno Azevedo já pediu folga em 10/03/2026. Aprove ou recuse o pedido.",
      });
      expect(await db.folga.count()).toBe(1);
    });
  });

  it("listarFolgasDaUnidade: o gestor vê as folgas da unidade, sem dados pessoais (D-16)", async () => {
    const bruno = await idDe("bruno.azevedo");
    await cadastrarFolga(db, gestorCentro, { funcionarioId: bruno, data: "2026-03-10" });
    await cadastrarFolga(db, gestorCentro, { funcionarioId: ana.id, data: "2026-03-02" });
    const { folgas: lista } = await listarFolgasDaUnidade(db, gestorCentro);
    expect(lista.map(({ id: _id, ...f }) => f)).toEqual([
      { funcionarioId: ana.id, nome: "Ana Souza", data: "2026-03-02", origem: "CADASTRADA_GESTOR", status: "APROVADA" },
      { funcionarioId: bruno, nome: "Bruno Azevedo", data: "2026-03-10", origem: "CADASTRADA_GESTOR", status: "APROVADA" },
    ]);
    expect((await listarFolgasDaUnidade(db, gestorNorte)).folgas).toEqual([]);
    expect((await listarFolgasDaUnidade(db, ana)).erro).toBe("Você não pode ver as folgas desta unidade.");
  });
});
