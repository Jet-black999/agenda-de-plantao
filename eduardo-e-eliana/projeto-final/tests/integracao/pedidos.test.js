import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { semear } from "../../prisma/dadosIniciais.js";
import { gerarEGravarEscala } from "@/lib/escala";
import { ajustarEscalaDoDia, aprovarPedido, listarPedidos, pedirFolga, recusarPedido } from "@/lib/folgas";
import { contarLivres, violacoes } from "../dominio/regras.js";
import { criarBancoDeTeste } from "./bancoDeTeste.js";

// Tarefa 18 (specs/004-pedir-folga/tasks.md, 18.5 a 18.14): pedir, listar,
// recusar e aprovar folga, com as permissões conferidas no servidor.

let banco;
let db;
let centro;
let admin;
let gestorCentro;
let gestorNorte;
let ana;
let bruno;

const sessao = (u) => ({ id: u.id, nome: u.nome, perfil: u.perfil, unidadeId: u.unidadeId });
const porLogin = async (login) => sessao(await db.usuario.findUnique({ where: { login } }));
// Relógio fixo: meio-dia em Brasília (15h UTC) do dia dado.
const meioDia = (data) => ({ agora: new Date(`${data}T15:00:00Z`) });

beforeEach(async () => {
  banco = await criarBancoDeTeste();
  db = banco.db;
  await semear(db);
  [centro] = await db.unidade.findMany({ orderBy: { id: "asc" } });
  admin = await porLogin("admin");
  gestorCentro = await porLogin("marina.rocha");
  gestorNorte = await porLogin("otavio.pires");
  ana = await porLogin("ana.souza");
  bruno = await porLogin("bruno.azevedo");
});

afterEach(async () => {
  await banco.apagar();
});

const folgasGravadas = () =>
  db.folga.findMany({ orderBy: { id: "asc" }, select: { usuarioId: true, data: true, origem: true, status: true } });

/** Cria um pedido pendente direto no banco. */
const pedidoPendente = (usuarioId, data) =>
  db.folga.create({ data: { usuarioId, data, origem: "PEDIDA", status: "PENDENTE" } });

describe("pedirFolga (18.5)", () => {
  it("CS-02: hoje 05/01, pedido para 12/01 é gravado como PENDENTE do usuário da sessão", async () => {
    expect(await pedirFolga(db, ana, { data: "2026-01-12" }, meioDia("2026-01-05"))).toEqual({
      ok: true,
      mensagem: "Pedido de folga para 12/01/2026 enviado. Ele fica pendente até o gestor decidir.",
    });
    expect(await folgasGravadas()).toEqual([
      { usuarioId: ana.id, data: "2026-01-12", origem: "PEDIDA", status: "PENDENTE" },
    ]);
  });

  it("CE-01: hoje 28/01, pedido para 03/02 (6 dias) é recusado com a mensagem da spec", async () => {
    expect(await pedirFolga(db, ana, { data: "2026-02-03" }, meioDia("2026-01-28"))).toEqual({
      erro: "A folga precisa ser pedida com 7 dias de antecedência.",
    });
    expect(await folgasGravadas()).toEqual([]);
  });

  it("4.6: hoje 28/01, pedido para 04/02 (7 dias) é aceito", async () => {
    expect((await pedirFolga(db, ana, { data: "2026-02-04" }, meioDia("2026-01-28"))).ok).toBe(true);
  });

  it("fuso: 01h30 UTC de 29/01 ainda é 28/01 em Brasília, e o pedido para 04/02 é aceito", async () => {
    const agora = new Date("2026-01-29T01:30:00Z");
    expect((await pedirFolga(db, ana, { data: "2026-02-04" }, { agora })).ok).toBe(true);
  });

  it.each(["PENDENTE", "APROVADA"])("CE-02/CE-03: com folga %s no dia, o novo pedido é recusado", async (status) => {
    await db.folga.create({ data: { usuarioId: ana.id, data: "2026-02-10", origem: "PEDIDA", status } });
    expect(await pedirFolga(db, ana, { data: "2026-02-10" }, meioDia("2026-01-05"))).toEqual({
      erro: "Você já tem um pedido pendente ou uma folga aprovada neste dia.",
    });
    expect(await db.folga.count()).toBe(1);
  });

  it("com um pedido RECUSADO no dia, pode pedir de novo (D-08)", async () => {
    await db.folga.create({ data: { usuarioId: ana.id, data: "2026-02-10", origem: "PEDIDA", status: "RECUSADA" } });
    expect((await pedirFolga(db, ana, { data: "2026-02-10" }, meioDia("2026-01-05"))).ok).toBe(true);
  });

  it.each(["", "10/02/2026", "2026-02-30", undefined])("data inválida (%j): recusado", async (data) => {
    expect(await pedirFolga(db, ana, { data }, meioDia("2026-01-05"))).toEqual({ erro: "Informe uma data válida." });
    expect(await folgasGravadas()).toEqual([]);
  });

  it("usuarioId e motivo enviados são ignorados: a folga é do usuário da sessão (D-03, D-12)", async () => {
    await pedirFolga(db, ana, { data: "2026-02-10", usuarioId: bruno.id, motivo: "consulta médica" }, meioDia("2026-01-05"));
    expect(await folgasGravadas()).toEqual([
      { usuarioId: ana.id, data: "2026-02-10", origem: "PEDIDA", status: "PENDENTE" },
    ]);
  });

  it("CE-05: gestor e administrador não pedem folga", async () => {
    for (const quem of [gestorCentro, admin]) {
      expect(await pedirFolga(db, quem, { data: "2026-02-10" }, meioDia("2026-01-05"))).toEqual({
        erro: "Ação não permitida.",
      });
    }
    expect(await folgasGravadas()).toEqual([]);
  });
});

describe("listarPedidos (18.7)", () => {
  beforeEach(async () => {
    await pedidoPendente(ana.id, "2026-02-10");
  });

  it("o funcionário vê o próprio pedido, com a data e o status", async () => {
    const { pedidos } = await listarPedidos(db, ana);
    expect(pedidos.map(({ id: _id, ...p }) => p)).toEqual([
      { data: "2026-02-10", origem: "PEDIDA", status: "PENDENTE" },
    ]);
  });

  it("o gestor da unidade vê o nome, a data e o status, sem CPF, e-mail nem telefone (D-16)", async () => {
    const { pedidos } = await listarPedidos(db, gestorCentro);
    expect(pedidos.map(({ id: _id, ...p }) => p)).toEqual([
      { funcionarioId: ana.id, nome: "Ana Souza", data: "2026-02-10", origem: "PEDIDA", status: "PENDENTE" },
    ]);
  });

  it("não aparece para o gestor de outra unidade nem para outro funcionário (CA-02)", async () => {
    expect((await listarPedidos(db, gestorNorte)).pedidos).toEqual([]);
    expect((await listarPedidos(db, bruno)).pedidos).toEqual([]);
  });

  it("o administrador não tem lista de pedidos (D-15)", async () => {
    expect(await listarPedidos(db, admin)).toEqual({ erro: "Ação não permitida." });
  });
});

describe("recusarPedido (18.9)", () => {
  let pedido;
  beforeEach(async () => {
    pedido = await pedidoPendente(ana.id, "2026-02-10");
  });

  it("CS-04: o gestor recusa; a funcionária vê recusado; fevereiro sai igual ao gerado sem o pedido", async () => {
    // Escala de fevereiro sem pedido nenhum, para comparar.
    const semPedido = await criarBancoDeTeste();
    await semear(semPedido.db);
    const [centroSem] = await semPedido.db.unidade.findMany({ orderBy: { id: "asc" } });
    const gestorSem = sessao(await semPedido.db.usuario.findUnique({ where: { login: "marina.rocha" } }));
    await gerarEGravarEscala(semPedido.db, gestorSem, { unidadeId: centroSem.id, ano: 2026, mes: 2 });
    const esperado = await semPedido.db.plantao.findMany({ orderBy: { id: "asc" }, select: { data: true, turno: true, usuario: { select: { login: true } } } });
    await semPedido.apagar();

    expect(await recusarPedido(db, gestorCentro, pedido.id)).toEqual({
      ok: true,
      mensagem: "Pedido de Ana Souza para 10/02/2026 recusado.",
    });
    expect((await listarPedidos(db, ana)).pedidos[0].status).toBe("RECUSADA");

    await gerarEGravarEscala(db, gestorCentro, { unidadeId: centro.id, ano: 2026, mes: 2 });
    const obtido = await db.plantao.findMany({ orderBy: { id: "asc" }, select: { data: true, turno: true, usuario: { select: { login: true } } } });
    expect(obtido).toEqual(esperado);
  });

  it("CE-07: pedido já decidido não é decidido de novo", async () => {
    await recusarPedido(db, gestorCentro, pedido.id);
    expect(await recusarPedido(db, gestorCentro, pedido.id)).toEqual({ erro: "Este pedido já foi decidido." });
    expect(await aprovarPedido(db, gestorCentro, pedido.id)).toEqual({ erro: "Este pedido já foi decidido." });
    expect((await db.folga.findUnique({ where: { id: pedido.id } })).status).toBe("RECUSADA");
  });

  it("CE-04/CE-06: gestor de outra unidade, funcionário e administrador são recusados", async () => {
    for (const quem of [gestorNorte, ana, bruno, admin]) {
      expect(await recusarPedido(db, quem, pedido.id)).toEqual({ erro: "Ação não permitida." });
    }
    expect((await db.folga.findUnique({ where: { id: pedido.id } })).status).toBe("PENDENTE");
  });

  it("pedido inexistente", async () => {
    expect(await recusarPedido(db, gestorCentro, 9999)).toEqual({ erro: "Pedido não encontrado." });
    expect(await recusarPedido(db, gestorCentro, "abc")).toEqual({ erro: "Pedido não encontrado." });
  });
});

describe("aprovarPedido sem escala no mês (18.11)", () => {
  it("CS-03: aprovado; gerando fevereiro depois, a funcionária não ocupa vaga em 10/02", async () => {
    const pedido = await pedidoPendente(ana.id, "2026-02-10");
    expect(await aprovarPedido(db, gestorCentro, pedido.id)).toEqual({
      ok: true,
      mensagem: "Pedido de Ana Souza para 10/02/2026 aprovado. A folga vale na próxima geração da escala de fevereiro.",
    });
    expect((await db.folga.findUnique({ where: { id: pedido.id } })).status).toBe("APROVADA");
    await gerarEGravarEscala(db, gestorCentro, { unidadeId: centro.id, ano: 2026, mes: 2 });
    expect(await db.plantao.count({ where: { usuarioId: ana.id, data: "2026-02-10" } })).toBe(0);
  });

  it("D-21: a aprovação não confere a antecedência (data já passada)", async () => {
    const pedido = await pedidoPendente(ana.id, "2020-01-10");
    expect((await aprovarPedido(db, gestorCentro, pedido.id)).ok).toBe(true);
  });

  it("CE-07: aprovar um pedido já APROVADO é recusado", async () => {
    const pedido = await pedidoPendente(ana.id, "2026-02-10");
    await aprovarPedido(db, gestorCentro, pedido.id);
    expect(await aprovarPedido(db, gestorCentro, pedido.id)).toEqual({ erro: "Este pedido já foi decidido." });
  });

  it("CE-04/CE-06: gestor de outra unidade e funcionário são recusados", async () => {
    const pedido = await pedidoPendente(ana.id, "2026-02-10");
    for (const quem of [gestorNorte, ana, admin]) {
      expect(await aprovarPedido(db, quem, pedido.id)).toEqual({ erro: "Ação não permitida." });
    }
    expect((await db.folga.findUnique({ where: { id: pedido.id } })).status).toBe("PENDENTE");
  });
});

describe("aprovarPedido com a escala já gerada (18.13)", () => {
  const plantoesGravados = () =>
    db.plantao.findMany({
      orderBy: { id: "asc" },
      select: { data: true, turno: true, usuarioId: true, status: true, motivo: true },
    });
  const idDe = async (login) => (await db.usuario.findUnique({ where: { login } })).id;

  it("CS-05: quem sai deixa a vaga para o substituto da RN6, e os outros dias ficam iguais", async () => {
    // Com o seed, a escala de janeiro é a do exemplo calculado na tarefa 7: a
    // primeira vaga da manhã de 20/01 é da Isabela Ramos (10ª do cadastro),
    // que faz aqui o papel da Carla do CS-05, e a substituta é a Ana Souza.
    await gerarEGravarEscala(db, gestorCentro, { unidadeId: centro.id, ano: 2026, mes: 1 });
    const antes = await plantoesGravados();
    const isabela = await idDe("isabela.ramos");
    const pedido = await pedidoPendente(isabela, "2026-01-20");

    expect(await aprovarPedido(db, gestorCentro, pedido.id)).toEqual({
      ok: true,
      mensagem:
        "Pedido de Isabela Ramos para 20/01/2026 aprovado. Na escala do dia, Ana Souza entrou no lugar de Isabela Ramos.",
    });
    const depois = await plantoesGravados();
    const trocadas = depois.filter((p, i) => JSON.stringify(p) !== JSON.stringify(antes[i]));
    expect(trocadas).toEqual([
      { data: "2026-01-20", turno: "MANHA", usuarioId: ana.id, status: "OCUPADO", motivo: null },
    ]);
    const plantoes = depois.map((p) => ({ ...p, funcionarioId: p.usuarioId }));
    expect(violacoes(plantoes, { ano: 2026, mes: 1, folgasAprovadas: [{ funcionarioId: isabela, data: "2026-01-20" }] }))
      .toEqual([]);
  });

  it("CE-09: 11 ativos e 2 folgas aprovadas em 20/01; a vaga de quem sai fica LIVRE por folga", async () => {
    await db.usuario.update({ where: { login: "larissa.cardoso" }, data: { ativo: false } });
    const deFolga = [await idDe("ana.souza"), await idDe("bruno.azevedo")];
    for (const usuarioId of deFolga) {
      await db.folga.create({ data: { usuarioId, data: "2026-01-20", origem: "CADASTRADA_GESTOR", status: "APROVADA" } });
    }
    await gerarEGravarEscala(db, gestorCentro, { unidadeId: centro.id, ano: 2026, mes: 1 });
    const doDia = await db.plantao.findMany({ where: { data: "2026-01-20" }, orderBy: { id: "asc" } });
    expect(doDia.filter((p) => p.status === "OCUPADO")).toHaveLength(9);
    const quemSai = doDia[0];
    const pedido = await pedidoPendente(quemSai.usuarioId, "2026-01-20");

    const resultado = await aprovarPedido(db, gestorCentro, pedido.id);
    expect(resultado.mensagem).toMatch(/aprovado\. Ninguém pôde substituir .+, e a vaga ficou livre \(funcionários de folga\)\.$/);
    expect(await db.plantao.findUnique({ where: { id: quemSai.id } })).toMatchObject({
      usuarioId: null, status: "LIVRE", motivo: "FUNCIONARIOS_DE_FOLGA",
    });
    const plantoes = (await db.plantao.findMany()).map((p) => ({ ...p, funcionarioId: p.usuarioId }));
    expect(contarLivres(plantoes)).toBe(1);
  });

  it("CS-06: quem não tem plantão no dia: a aprovação é gravada, e nenhum plantão muda", async () => {
    // Carla Mendes (3ª) está de folga semanal em 20/01 na escala do seed.
    await gerarEGravarEscala(db, gestorCentro, { unidadeId: centro.id, ano: 2026, mes: 1 });
    const antes = await plantoesGravados();
    const carla = await idDe("carla.mendes");
    expect(antes.some((p) => p.usuarioId === carla && p.data === "2026-01-20")).toBe(false);
    const pedido = await pedidoPendente(carla, "2026-01-20");

    expect((await aprovarPedido(db, gestorCentro, pedido.id)).mensagem).toBe(
      "Pedido de Carla Mendes para 20/01/2026 aprovado. A pessoa não tinha plantão nesse dia, e a escala não mudou.",
    );
    expect((await db.folga.findUnique({ where: { id: pedido.id } })).status).toBe("APROVADA");
    expect(await plantoesGravados()).toEqual(antes);
  });

  it("D-20: se a gravação do ajuste falhar, o pedido continua PENDENTE e a escala fica como estava", async () => {
    await gerarEGravarEscala(db, gestorCentro, { unidadeId: centro.id, ano: 2026, mes: 1 });
    const antes = await plantoesGravados();
    const isabela = await idDe("isabela.ramos");
    const pedido = await pedidoPendente(isabela, "2026-01-20");
    // O ajuste grava a vaga nova e só depois falha: a transação desfaz tudo.
    const ajustar = async (tx, alvo) => {
      await ajustarEscalaDoDia(tx, alvo);
      throw new Error("falha simulada na gravação");
    };

    expect(await aprovarPedido(db, gestorCentro, pedido.id, { ajustar })).toEqual({
      erro: "Não foi possível aprovar o pedido. Tente de novo.",
    });
    expect((await db.folga.findUnique({ where: { id: pedido.id } })).status).toBe("PENDENTE");
    expect(await plantoesGravados()).toEqual(antes);
  });
});
