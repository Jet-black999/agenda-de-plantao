import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { semear } from "../../prisma/dadosIniciais.js";
import { gerarEscala } from "@/dominio/gerarEscala";
import { buscarEscalaDoMes, gerarEGravarEscala } from "@/lib/escala";
import { criarBancoDeTeste } from "./bancoDeTeste.js";

// Tarefa 13 do plano: gerar e gravar a escala pela tela (História 1,
// critério 1.6) com as permissões da História 3 checadas no servidor.

let banco;
let db;
let centro;
let norte;
let admin;
let gestorCentro;
let gestorNorte;
let ana;

beforeEach(async () => {
  banco = await criarBancoDeTeste();
  db = banco.db;
  await semear(db);
  [centro, norte] = await db.unidade.findMany({ orderBy: { id: "asc" } });
  const porLogin = async (login) => {
    const u = await db.usuario.findUnique({ where: { login } });
    return { id: u.id, nome: u.nome, perfil: u.perfil, unidadeId: u.unidadeId };
  };
  admin = await porLogin("admin");
  gestorCentro = await porLogin("marina.rocha");
  gestorNorte = await porLogin("otavio.pires");
  ana = await porLogin("ana.souza");
});

afterEach(async () => {
  await banco.apagar();
});

const janeiro = () => ({ unidadeId: centro.id, ano: 2026, mes: 1 });

async function escalasGravadas() {
  return db.escala.findMany({ include: { _count: { select: { plantoes: true } } } });
}

describe("gerarEGravarEscala", () => {
  it("o gestor gera janeiro da própria unidade: 279 plantões gravados, todos ocupados (1.1)", async () => {
    const resultado = await gerarEGravarEscala(db, gestorCentro, janeiro());
    expect(resultado.ok).toBe(true);

    const [escala] = await escalasGravadas();
    expect(escala).toMatchObject({ unidadeId: centro.id, ano: 2026, mes: 1 });
    expect(escala._count.plantoes).toBe(31 * 9);
    expect(await db.plantao.count({ where: { status: "LIVRE" } })).toBe(0);
  });

  it("entram só os funcionários ativos da unidade e só as folgas aprovadas do mês", async () => {
    const bruno = await db.usuario.update({ where: { login: "bruno.azevedo" }, data: { ativo: false } });
    const carla = await db.usuario.findUnique({ where: { login: "carla.mendes" } });
    await db.folga.createMany({
      data: [
        { usuarioId: ana.id, data: "2026-01-10", origem: "CADASTRADA_GESTOR", status: "APROVADA" },
        { usuarioId: carla.id, data: "2026-01-11", origem: "PEDIDA", status: "PENDENTE" },
        { usuarioId: carla.id, data: "2026-01-12", origem: "PEDIDA", status: "RECUSADA" },
        { usuarioId: ana.id, data: "2026-02-03", origem: "CADASTRADA_GESTOR", status: "APROVADA" },
      ],
    });

    let entradaRecebida;
    const espiao = (entrada) => {
      entradaRecebida = entrada;
      return gerarEscala(entrada);
    };
    await gerarEGravarEscala(db, gestorCentro, janeiro(), { gerar: espiao });

    // 12 funcionários no seed, menos o Bruno desativado. Gestores e admin fora.
    const ativos = await db.usuario.findMany({
      where: { unidadeId: centro.id, perfil: "FUNCIONARIO", ativo: true },
      orderBy: { id: "asc" },
    });
    expect(ativos).toHaveLength(11);
    expect(entradaRecebida.funcionarios).toEqual(ativos.map((f) => ({ id: f.id, ativo: true })));
    expect(entradaRecebida.funcionarios.some((f) => f.id === bruno.id)).toBe(false);
    expect(entradaRecebida.folgasAprovadas).toEqual([{ funcionarioId: ana.id, data: "2026-01-10" }]);
    expect(
      await db.plantao.count({ where: { usuarioId: ana.id, data: "2026-01-10" } }),
    ).toBe(0); // 1.2
  });

  describe("gerar de novo (1.6)", () => {
    it("sem confirmação, pede confirmação e nada muda", async () => {
      await gerarEGravarEscala(db, gestorCentro, janeiro());
      const [antes] = await escalasGravadas();

      const resultado = await gerarEGravarEscala(db, gestorCentro, janeiro());

      expect(resultado).toEqual({ precisaConfirmar: true });
      const depois = await escalasGravadas();
      expect(depois).toHaveLength(1);
      expect(depois[0].id).toBe(antes.id);
      expect(depois[0].geradaEm).toEqual(antes.geradaEm);
    });

    it("confirmado, substitui a escala do mês e mantém a de outro mês", async () => {
      await gerarEGravarEscala(db, gestorCentro, janeiro());
      await gerarEGravarEscala(db, gestorCentro, { ...janeiro(), mes: 2 });
      const antes = await escalasGravadas();
      const janeiroAntes = antes.find((e) => e.mes === 1);
      const fevereiroAntes = antes.find((e) => e.mes === 2);

      const resultado = await gerarEGravarEscala(db, gestorCentro, { ...janeiro(), confirmar: true });

      expect(resultado.ok).toBe(true);
      const depois = await escalasGravadas();
      expect(depois).toHaveLength(2);
      const janeiroDepois = depois.find((e) => e.mes === 1);
      expect(janeiroDepois.id).not.toBe(janeiroAntes.id);
      expect(janeiroDepois._count.plantoes).toBe(31 * 9);
      expect(depois.find((e) => e.mes === 2)).toEqual(fevereiroAntes);
      expect(await db.plantao.count()).toBe(31 * 9 + 28 * 9);
    });
  });

  describe("permissões no servidor (História 3)", () => {
    it("o funcionário é recusado e nada é gravado (3.1)", async () => {
      const resultado = await gerarEGravarEscala(db, ana, janeiro());
      expect(resultado.erro).toBe("Você não tem permissão para gerar a escala desta unidade.");
      expect(await db.escala.count()).toBe(0);
    });

    it("o gestor de outra unidade é recusado e nada é gravado (3.5)", async () => {
      const resultado = await gerarEGravarEscala(db, gestorNorte, janeiro());
      expect(resultado.erro).toBe("Você não tem permissão para gerar a escala desta unidade.");
      expect(await db.escala.count()).toBe(0);
    });

    it("o administrador gera a escala de qualquer unidade (3.4)", async () => {
      expect((await gerarEGravarEscala(db, admin, janeiro())).ok).toBe(true);
      expect(
        (await gerarEGravarEscala(db, admin, { unidadeId: norte.id, ano: 2026, mes: 1 })).ok,
      ).toBe(true);
      expect(await db.escala.count()).toBe(2);
    });
  });

  it("uma unidade sem funcionários gera o mês com todas as vagas livres (caso de borda)", async () => {
    await gerarEGravarEscala(db, gestorNorte, { unidadeId: norte.id, ano: 2026, mes: 2 });
    expect(await db.plantao.count({ where: { status: "LIVRE" } })).toBe(28 * 9);
  });

  it("mês fora de 1 a 12 é recusado", async () => {
    const resultado = await gerarEGravarEscala(db, gestorCentro, { ...janeiro(), mes: 13 });
    expect(resultado.erro).toBe("Mês inválido.");
    expect(await db.escala.count()).toBe(0);
  });

  it("unidade que não existe é recusada", async () => {
    const resultado = await gerarEGravarEscala(db, admin, { unidadeId: 999, ano: 2026, mes: 1 });
    expect(resultado.erro).toBe("Unidade não encontrada.");
  });

  it("uma escala que não passa na conferência das regras não é salva, e a anterior continua (caso de borda)", async () => {
    await gerarEGravarEscala(db, gestorCentro, janeiro());
    const [antes] = await escalasGravadas();

    // Gerador com defeito: devolve só as 9 vagas do dia 1, e o mês fica sem
    // as vagas dos outros dias (RN1).
    const comDefeito = (entrada) => ({
      plantoes: gerarEscala(entrada).plantoes.filter((p) => p.data === "2026-01-01"),
    });
    const resultado = await gerarEGravarEscala(
      db,
      gestorCentro,
      { ...janeiro(), confirmar: true },
      { gerar: comDefeito },
    );

    expect(resultado.erro).toBe(
      "A escala gerada não passou na conferência das regras e não foi salva. A escala anterior continua valendo. Tente gerar de novo.",
    );
    expect(await escalasGravadas()).toEqual([antes]);
  });
});

describe("buscarEscalaDoMes", () => {
  it("sem escala gerada, devolve a unidade e escala nula", async () => {
    const visao = await buscarEscalaDoMes(db, gestorCentro, janeiro());
    expect(visao.unidade).toEqual({ id: centro.id, nome: "Unidade Centro" });
    expect(visao.escala).toBeNull();
    expect(visao.funcionariosAtivos).toBe(12);
  });

  it("com escala, devolve os plantões e as pessoas em ordem alfabética", async () => {
    await gerarEGravarEscala(db, gestorCentro, janeiro());
    const visao = await buscarEscalaDoMes(db, ana, janeiro());
    expect(visao.escala.plantoes).toHaveLength(31 * 9);
    expect(visao.escala.plantoes[0]).toEqual({
      data: "2026-01-01",
      turno: "MANHA",
      funcionarioId: expect.any(Number),
      status: "OCUPADO",
      motivo: null,
    });
    expect(visao.pessoas.map((p) => p.nome).slice(0, 3)).toEqual([
      "Ana Lima",
      "Ana Souza",
      "Bruno Azevedo",
    ]);
  });

  it("o funcionário não recebe o e-mail dos colegas (5.4)", async () => {
    const visao = await buscarEscalaDoMes(db, ana, janeiro());
    expect(visao.pessoas.every((p) => p.email === undefined)).toBe(true);
  });

  it("o gestor da unidade recebe o e-mail para a busca (5.3)", async () => {
    const visao = await buscarEscalaDoMes(db, gestorCentro, janeiro());
    expect(visao.pessoas.find((p) => p.nome === "Ana Souza").email).toBe("ana.souza@exemplo.com");
  });

  it("quem foi desativado continua na lista do mês em que tem plantão (D1)", async () => {
    await gerarEGravarEscala(db, gestorCentro, janeiro());
    await db.usuario.update({ where: { login: "bruno.azevedo" }, data: { ativo: false } });
    const comEscala = await buscarEscalaDoMes(db, gestorCentro, janeiro());
    expect(comEscala.pessoas.find((p) => p.nome === "Bruno Azevedo")).toMatchObject({ ativo: false });

    const semEscala = await buscarEscalaDoMes(db, gestorCentro, { ...janeiro(), mes: 3 });
    expect(semEscala.pessoas.some((p) => p.nome === "Bruno Azevedo")).toBe(false);
  });

  it("devolve as folgas aprovadas do mês, para a lista marcar a folga", async () => {
    await db.folga.create({
      data: { usuarioId: ana.id, data: "2026-01-10", origem: "CADASTRADA_GESTOR", status: "APROVADA" },
    });
    const visao = await buscarEscalaDoMes(db, gestorCentro, janeiro());
    expect(visao.folgasAprovadas).toEqual([{ funcionarioId: ana.id, data: "2026-01-10" }]);
  });

  it("o gestor de outra unidade é recusado", async () => {
    const visao = await buscarEscalaDoMes(db, gestorNorte, janeiro());
    expect(visao.erro).toBe("Você não tem permissão para ver a escala desta unidade.");
  });
});
