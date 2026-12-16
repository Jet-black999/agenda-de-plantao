import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { criarBancoDeTeste } from "./bancoDeTeste.js";

// Tarefa 11 do plano: o modelo de dados do design.md e as restrições que o
// banco garante sozinho, mesmo que uma tela esqueça de conferir.

let banco;
let db;

beforeEach(async () => {
  banco = await criarBancoDeTeste();
  db = banco.db;
});

afterEach(async () => {
  await banco.apagar();
});

let sequencia = 0;
function dadosDeUsuario(extra = {}) {
  sequencia++;
  return {
    nome: `Pessoa ${sequencia}`,
    cpf: String(sequencia).padStart(11, "0"),
    email: `pessoa${sequencia}@exemplo.com`,
    telefone: "11999990000",
    login: `pessoa${sequencia}`,
    senhaHash: "hash",
    perfil: "FUNCIONARIO",
    ...extra,
  };
}

describe("usuário", () => {
  it("nasce ativo", async () => {
    const usuario = await db.usuario.create({ data: dadosDeUsuario() });
    expect(usuario.ativo).toBe(true);
  });

  it("o administrador não tem unidade", async () => {
    const admin = await db.usuario.create({ data: dadosDeUsuario({ perfil: "ADMIN" }) });
    expect(admin.unidadeId).toBeNull();
  });

  it("perfil fora de ADMIN, GESTOR e FUNCIONARIO é recusado", async () => {
    await expect(
      db.usuario.create({ data: dadosDeUsuario({ perfil: "CHEFE" }) }),
    ).rejects.toThrow();
  });

  describe("CPF, e-mail e login únicos, também entre desativados (5.2)", () => {
    it("CPF repetido é recusado", async () => {
      await db.usuario.create({ data: dadosDeUsuario({ cpf: "52998224725" }) });
      await expect(
        db.usuario.create({ data: dadosDeUsuario({ cpf: "52998224725" }) }),
      ).rejects.toThrow();
    });

    it("e-mail repetido é recusado", async () => {
      await db.usuario.create({ data: dadosDeUsuario({ email: "ana@exemplo.com" }) });
      await expect(
        db.usuario.create({ data: dadosDeUsuario({ email: "ana@exemplo.com" }) }),
      ).rejects.toThrow();
    });

    it("login repetido é recusado", async () => {
      await db.usuario.create({ data: dadosDeUsuario({ login: "ana" }) });
      await expect(
        db.usuario.create({ data: dadosDeUsuario({ login: "ana" }) }),
      ).rejects.toThrow();
    });

    it("o CPF de um usuário desativado continua ocupado (D1)", async () => {
      await db.usuario.create({
        data: dadosDeUsuario({ cpf: "52998224725", ativo: false }),
      });
      await expect(
        db.usuario.create({ data: dadosDeUsuario({ cpf: "52998224725" }) }),
      ).rejects.toThrow();
    });
  });
});

describe("folga", () => {
  it("guarda origem e status, sem motivo (D-03 da História 4)", async () => {
    const ana = await db.usuario.create({ data: dadosDeUsuario() });
    const folga = await db.folga.create({
      data: { usuarioId: ana.id, data: "2026-01-10", origem: "PEDIDA", status: "PENDENTE" },
    });
    expect(folga).toEqual({
      id: folga.id,
      usuarioId: ana.id,
      data: "2026-01-10",
      origem: "PEDIDA",
      status: "PENDENTE",
    });
  });

  it("aceita mais de uma folga do mesmo usuário na mesma data (D-04 da História 4)", async () => {
    const ana = await db.usuario.create({ data: dadosDeUsuario() });
    const folga = { usuarioId: ana.id, data: "2026-02-10", origem: "PEDIDA" };
    await db.folga.create({ data: { ...folga, status: "RECUSADA" } });
    await db.folga.create({ data: { ...folga, status: "PENDENTE" } });
    expect(await db.folga.count()).toBe(2);
  });
});

describe("escala e plantões", () => {
  async function escalaDeJaneiro() {
    const unidade = await db.unidade.create({ data: { nome: "Centro" } });
    const ana = await db.usuario.create({
      data: dadosDeUsuario({ unidadeId: unidade.id }),
    });
    const escala = await db.escala.create({
      data: {
        unidadeId: unidade.id,
        ano: 2026,
        mes: 1,
        plantoes: {
          create: [
            { data: "2026-01-01", turno: "MANHA", usuarioId: ana.id, status: "OCUPADO" },
            { data: "2026-01-01", turno: "MANHA", status: "LIVRE", motivo: "FUNCIONARIOS_INSUFICIENTES" },
          ],
        },
      },
    });
    return { unidade, ana, escala };
  }

  it("um plantão LIVRE fica sem funcionário e com o motivo", async () => {
    await escalaDeJaneiro();
    const livre = await db.plantao.findFirst({ where: { status: "LIVRE" } });
    expect(livre.usuarioId).toBeNull();
    expect(livre.motivo).toBe("FUNCIONARIOS_INSUFICIENTES");
  });

  it("a escala guarda quando foi gerada", async () => {
    const { escala } = await escalaDeJaneiro();
    expect(escala.geradaEm).toBeInstanceOf(Date);
  });

  it("apagar a escala apaga os plantões dela (1.6)", async () => {
    const { escala } = await escalaDeJaneiro();
    await db.escala.delete({ where: { id: escala.id } });
    expect(await db.plantao.count()).toBe(0);
  });

  it("uma unidade tem no máximo uma escala por mês (RN8)", async () => {
    const { unidade } = await escalaDeJaneiro();
    await expect(
      db.escala.create({ data: { unidadeId: unidade.id, ano: 2026, mes: 1 } }),
    ).rejects.toThrow();
  });

  it("a mesma unidade pode ter escalas de meses diferentes", async () => {
    const { unidade } = await escalaDeJaneiro();
    await db.escala.create({ data: { unidadeId: unidade.id, ano: 2026, mes: 2 } });
    expect(await db.escala.count()).toBe(2);
  });

  it("turno fora de MANHA, TARDE e NOITE é recusado", async () => {
    const { escala } = await escalaDeJaneiro();
    await expect(
      db.plantao.create({
        data: { escalaId: escala.id, data: "2026-01-02", turno: "MADRUGADA", status: "LIVRE" },
      }),
    ).rejects.toThrow();
  });
});

describe("unidade", () => {
  it("o banco recusa excluir uma unidade com usuários (RN15)", async () => {
    const unidade = await db.unidade.create({ data: { nome: "Centro" } });
    await db.usuario.create({ data: dadosDeUsuario({ unidadeId: unidade.id }) });
    await expect(db.unidade.delete({ where: { id: unidade.id } })).rejects.toThrow();
  });

  it("o banco recusa excluir uma unidade com escalas (RN15)", async () => {
    const unidade = await db.unidade.create({ data: { nome: "Centro" } });
    await db.escala.create({ data: { unidadeId: unidade.id, ano: 2026, mes: 1 } });
    await expect(db.unidade.delete({ where: { id: unidade.id } })).rejects.toThrow();
  });

  it("uma unidade vazia pode ser excluída", async () => {
    const unidade = await db.unidade.create({ data: { nome: "Centro" } });
    await db.unidade.delete({ where: { id: unidade.id } });
    expect(await db.unidade.count()).toBe(0);
  });
});
