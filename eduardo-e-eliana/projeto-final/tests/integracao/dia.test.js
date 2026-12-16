import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { semear } from "../../prisma/dadosIniciais.js";
import { buscarDia, gerarEGravarEscala } from "@/lib/escala";
import { criarBancoDeTeste } from "./bancoDeTeste.js";

// Tarefa 14 do plano: consultar um dia da escala (História 2). Só o nome dos
// colegas aparece (5.4).

let banco;
let db;
let centro;
let norte;
let gestorCentro;
let gestorNorte;
let ana;

const comoSessao = (u) => ({ id: u.id, nome: u.nome, perfil: u.perfil, unidadeId: u.unidadeId });

beforeEach(async () => {
  banco = await criarBancoDeTeste();
  db = banco.db;
  await semear(db);
  [centro, norte] = await db.unidade.findMany({ orderBy: { id: "asc" } });
  const porLogin = async (login) =>
    comoSessao(await db.usuario.findUnique({ where: { login } }));
  gestorCentro = await porLogin("marina.rocha");
  gestorNorte = await porLogin("otavio.pires");
  ana = await porLogin("ana.souza");
});

afterEach(async () => {
  await banco.apagar();
});

describe("buscarDia", () => {
  it("sem escala no mês, avisa que não há escala", async () => {
    const dia = await buscarDia(db, ana, { unidadeId: centro.id, data: "2026-01-20" });
    expect(dia.unidade).toEqual({ id: centro.id, nome: "Unidade Centro" });
    expect(dia.escala).toBe(false);
    expect(dia.turnos).toEqual([]);
  });

  it("com escala, mostra os três turnos com 3 nomes cada (2.1)", async () => {
    await gerarEGravarEscala(db, gestorCentro, { unidadeId: centro.id, ano: 2026, mes: 1 });
    const dia = await buscarDia(db, ana, { unidadeId: centro.id, data: "2026-01-20" });

    expect(dia.escala).toBe(true);
    expect(dia.turnos.map((t) => t.turno)).toEqual(["MANHA", "TARDE", "NOITE"]);
    for (const turno of dia.turnos) {
      expect(turno.pessoas).toHaveLength(3);
      expect(turno.vagasLivres).toBe(0);
      expect(turno.motivo).toBeNull();
    }
    // As 9 pessoas do dia são diferentes (RN2).
    const ids = dia.turnos.flatMap((t) => t.pessoas.map((p) => p.id));
    expect(new Set(ids).size).toBe(9);
  });

  it("de cada colega, só o id e o nome, sem CPF, e-mail nem telefone (5.4)", async () => {
    await gerarEGravarEscala(db, gestorCentro, { unidadeId: centro.id, ano: 2026, mes: 1 });
    const dia = await buscarDia(db, ana, { unidadeId: centro.id, data: "2026-01-20" });
    for (const pessoa of dia.turnos.flatMap((t) => t.pessoas)) {
      expect(Object.keys(pessoa).sort()).toEqual(["id", "nome"]);
    }
  });

  it("um turno incompleto mostra quantas vagas faltam e o motivo (2.2)", async () => {
    const [carla, bruno, diego, elisa, fabio, gabriela] = await Promise.all(
      ["carla.mendes", "bruno.azevedo", "diego.martins", "elisa.fonseca", "fabio.nogueira", "gabriela.torres"]
        .map((login) => db.usuario.findUnique({ where: { login } })),
    );
    const ocupado = (turno, u) => ({ data: "2026-01-20", turno, usuarioId: u.id, status: "OCUPADO" });
    const livre = (turno, motivo) => ({ data: "2026-01-20", turno, status: "LIVRE", motivo });
    // Escala montada à mão: manhã completa; tarde com 1 vaga livre por folga;
    // noite com as 3 vagas livres por falta de gente.
    await db.escala.create({
      data: {
        unidadeId: centro.id,
        ano: 2026,
        mes: 1,
        plantoes: {
          create: [
            ocupado("MANHA", carla), ocupado("MANHA", bruno), ocupado("MANHA", diego),
            ocupado("TARDE", elisa), ocupado("TARDE", fabio), livre("TARDE", "FUNCIONARIOS_DE_FOLGA"),
            livre("NOITE", "FUNCIONARIOS_INSUFICIENTES"),
            livre("NOITE", "FUNCIONARIOS_INSUFICIENTES"),
            livre("NOITE", "FUNCIONARIOS_INSUFICIENTES"),
          ],
        },
      },
    });

    const dia = await buscarDia(db, ana, { unidadeId: centro.id, data: "2026-01-20" });

    expect(dia.turnos).toEqual([
      {
        turno: "MANHA",
        pessoas: [
          { id: bruno.id, nome: "Bruno Azevedo" },
          { id: carla.id, nome: "Carla Mendes" },
          { id: diego.id, nome: "Diego Martins" },
        ],
        vagasLivres: 0,
        motivo: null,
      },
      {
        turno: "TARDE",
        pessoas: [
          { id: elisa.id, nome: "Elisa Fonseca" },
          { id: fabio.id, nome: "Fábio Nogueira" },
        ],
        vagasLivres: 1,
        motivo: "FUNCIONARIOS_DE_FOLGA",
      },
      { turno: "NOITE", pessoas: [], vagasLivres: 3, motivo: "FUNCIONARIOS_INSUFICIENTES" },
    ]);
    expect(gabriela).toBeTruthy(); // não escalada: não aparece em nenhum turno
  });

  it("o gestor de outra unidade é recusado", async () => {
    const dia = await buscarDia(db, gestorNorte, { unidadeId: centro.id, data: "2026-01-20" });
    expect(dia.erro).toBe("Você não tem permissão para ver a escala desta unidade.");
  });

  it("um funcionário de outra unidade é recusado (3.1)", async () => {
    const outro = await db.usuario.create({
      data: {
        nome: "Paulo Norte", cpf: "98765432100", email: "paulo@exemplo.com", telefone: "11990009999",
        login: "paulo.norte", senhaHash: "x", perfil: "FUNCIONARIO", unidadeId: norte.id,
      },
    });
    const dia = await buscarDia(db, comoSessao(outro), { unidadeId: centro.id, data: "2026-01-20" });
    expect(dia.erro).toBe("Você não tem permissão para ver a escala desta unidade.");
  });

  it.each(["2026-02-30", "2026-13-01", "20-01-2026", "", undefined])(
    "data inválida (%j) é recusada",
    async (data) => {
      const dia = await buscarDia(db, ana, { unidadeId: centro.id, data });
      expect(dia.erro).toBe("Data inválida.");
    },
  );
});
