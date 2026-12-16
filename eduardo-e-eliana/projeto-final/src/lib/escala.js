// Gerar, gravar e consultar a escala do mês (tarefa 13 do plano).
// Recebe o cliente do banco por parâmetro, para os testes usarem um banco
// próprio. As server actions passam o cliente da aplicação.

import { violacoes } from "@/dominio/conferirEscala";
import { diasDoMes } from "@/dominio/datas";
import { gerarEscala } from "@/dominio/gerarEscala";
import { pode } from "./permissoes.js";

export const MENSAGENS_ESCALA = {
  SEM_PERMISSAO_GERAR: "Você não tem permissão para gerar a escala desta unidade.",
  SEM_PERMISSAO_VER: "Você não tem permissão para ver a escala desta unidade.",
  MES_INVALIDO: "Mês inválido.",
  DATA_INVALIDA: "Data inválida.",
  UNIDADE_INEXISTENTE: "Unidade não encontrada.",
  CONFERENCIA:
    "A escala gerada não passou na conferência das regras e não foi salva. " +
    "A escala anterior continua valendo. Tente gerar de novo.",
};

function mesValido(ano, mes) {
  return Number.isInteger(ano) && ano >= 2000 && ano <= 2100 &&
    Number.isInteger(mes) && mes >= 1 && mes <= 12;
}

// Primeiro e último dia do mês, para filtrar as folgas (datas são texto
// AAAA-MM-DD, então a ordem do texto é a ordem das datas).
function limitesDoMes(ano, mes) {
  const dias = diasDoMes(ano, mes);
  return { gte: dias[0], lte: dias[dias.length - 1] };
}

async function folgasAprovadasDoMes(db, unidadeId, ano, mes) {
  const folgas = await db.folga.findMany({
    where: {
      status: "APROVADA",
      data: limitesDoMes(ano, mes),
      usuario: { unidadeId },
    },
    orderBy: [{ data: "asc" }, { usuarioId: "asc" }],
    select: { usuarioId: true, data: true },
  });
  return folgas.map((f) => ({ funcionarioId: f.usuarioId, data: f.data }));
}

/**
 * Gera a escala do mês e grava. Se o mês já tem escala, só substitui com
 * `confirmar` (1.6, RN8): a anterior é apagada e a nova gravada na mesma
 * transação (D7).
 *
 * @param {import("../generated/prisma/index.js").PrismaClient} db
 * @param {{ id: number, perfil: string, unidadeId: number|null }} usuario  o da sessão
 * @param {{ unidadeId: number, ano: number, mes: number, confirmar?: boolean }} pedido
 * @param {{ gerar?: typeof gerarEscala }} [opcoes]  `gerar` troca o gerador nos testes
 * @returns {Promise<{ ok: true } | { precisaConfirmar: true } | { erro: string }>}
 */
export async function gerarEGravarEscala(
  db,
  usuario,
  { unidadeId, ano, mes, confirmar = false },
  { gerar = gerarEscala } = {},
) {
  if (!pode(usuario, "GERAR_ESCALA", { unidadeId })) {
    return { erro: MENSAGENS_ESCALA.SEM_PERMISSAO_GERAR };
  }
  if (!mesValido(ano, mes)) return { erro: MENSAGENS_ESCALA.MES_INVALIDO };

  const unidade = await db.unidade.findUnique({ where: { id: unidadeId } });
  if (!unidade) return { erro: MENSAGENS_ESCALA.UNIDADE_INEXISTENTE };

  const existente = await db.escala.findUnique({
    where: { unidadeId_ano_mes: { unidadeId, ano, mes } },
  });
  if (existente && !confirmar) return { precisaConfirmar: true };

  // Só funcionários ativos da unidade entram (spec, Definições), em ordem de
  // cadastro. Gestores e administradores não.
  const funcionarios = await db.usuario.findMany({
    where: { unidadeId, perfil: "FUNCIONARIO", ativo: true },
    orderBy: { id: "asc" },
    select: { id: true, ativo: true },
  });
  const folgasAprovadas = await folgasAprovadasDoMes(db, unidadeId, ano, mes);

  const { plantoes } = gerar({ ano, mes, funcionarios, folgasAprovadas });

  // Caso de borda da spec: uma escala que quebra RN1 a RN4 não é salva.
  if (violacoes(plantoes, { ano, mes, folgasAprovadas }).length > 0) {
    return { erro: MENSAGENS_ESCALA.CONFERENCIA };
  }

  await db.$transaction(async (tx) => {
    if (existente) await tx.escala.delete({ where: { id: existente.id } });
    const escala = await tx.escala.create({ data: { unidadeId, ano, mes } });
    await tx.plantao.createMany({
      data: plantoes.map((p) => ({
        escalaId: escala.id,
        data: p.data,
        turno: p.turno,
        usuarioId: p.funcionarioId,
        status: p.status,
        motivo: p.motivo,
      })),
    });
  });

  return { ok: true };
}

/**
 * Tudo o que a tela do mês precisa. As pessoas são os funcionários ativos da
 * unidade e quem tem plantão na escala (um desativado continua aparecendo nos
 * meses já gerados, D1). O e-mail só vai para quem pode vê-lo (5.3 a 5.6), e
 * serve à busca.
 *
 * @returns {Promise<{ erro: string } | {
 *   unidade: { id: number, nome: string },
 *   escala: null | { geradaEm: Date, plantoes: object[] },
 *   pessoas: { id: number, nome: string, ativo: boolean, email?: string }[],
 *   folgasAprovadas: { funcionarioId: number, data: string }[],
 *   funcionariosAtivos: number,
 * }>}
 */
export async function buscarEscalaDoMes(db, usuario, { unidadeId, ano, mes }) {
  if (!pode(usuario, "CONSULTAR_ESCALA", { unidadeId })) {
    return { erro: MENSAGENS_ESCALA.SEM_PERMISSAO_VER };
  }
  if (!mesValido(ano, mes)) return { erro: MENSAGENS_ESCALA.MES_INVALIDO };

  const unidade = await db.unidade.findUnique({
    where: { id: unidadeId },
    select: { id: true, nome: true },
  });
  if (!unidade) return { erro: MENSAGENS_ESCALA.UNIDADE_INEXISTENTE };

  const escala = await db.escala.findUnique({
    where: { unidadeId_ano_mes: { unidadeId, ano, mes } },
    select: {
      geradaEm: true,
      plantoes: {
        orderBy: { id: "asc" },
        select: { data: true, turno: true, usuarioId: true, status: true, motivo: true },
      },
    },
  });

  const idsNaEscala = [
    ...new Set((escala?.plantoes ?? []).map((p) => p.usuarioId).filter((id) => id != null)),
  ];
  const pessoas = await db.usuario.findMany({
    where: {
      perfil: "FUNCIONARIO",
      OR: [{ unidadeId, ativo: true }, { id: { in: idsNaEscala } }],
    },
    select: { id: true, nome: true, ativo: true, email: true, perfil: true, unidadeId: true },
  });
  pessoas.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  return {
    unidade,
    escala: escala && {
      geradaEm: escala.geradaEm,
      plantoes: escala.plantoes.map((p) => ({
        data: p.data,
        turno: p.turno,
        funcionarioId: p.usuarioId,
        status: p.status,
        motivo: p.motivo,
      })),
    },
    pessoas: pessoas.map(({ id, nome, ativo, email, perfil, unidadeId: uid }) => ({
      id,
      nome,
      ativo,
      ...(pode(usuario, "VER_DADOS_PESSOAIS", { perfil, unidadeId: uid }) ? { email } : {}),
    })),
    folgasAprovadas: await folgasAprovadasDoMes(db, unidadeId, ano, mes),
    funcionariosAtivos: pessoas.filter((p) => p.ativo && p.unidadeId === unidadeId).length,
  };
}

const TURNOS = ["MANHA", "TARDE", "NOITE"];

/** { ano, mes } de uma data AAAA-MM-DD que existe no calendário; senão, null. */
function lerData(data) {
  const partes = /^(\d{4})-(\d{2})-\d{2}$/.exec(String(data ?? ""));
  if (!partes) return null;
  const ano = Number(partes[1]);
  const mes = Number(partes[2]);
  if (!mesValido(ano, mes) || !diasDoMes(ano, mes).includes(data)) return null;
  return { ano, mes };
}

/**
 * Um dia da escala (História 2): os três turnos, os nomes de quem está em cada
 * um e, no turno incompleto, quantas vagas faltam e o motivo (2.1, 2.2). Dos
 * colegas, só o nome (5.4).
 *
 * @returns {Promise<{ erro: string } | {
 *   unidade: { id: number, nome: string },
 *   escala: boolean,
 *   turnos: { turno: string, pessoas: { id: number, nome: string }[],
 *             vagasLivres: number, motivo: string|null }[],
 * }>}
 */
export async function buscarDia(db, usuario, { unidadeId, data }) {
  if (!pode(usuario, "CONSULTAR_ESCALA", { unidadeId })) {
    return { erro: MENSAGENS_ESCALA.SEM_PERMISSAO_VER };
  }
  const mesDoDia = lerData(data);
  if (!mesDoDia) return { erro: MENSAGENS_ESCALA.DATA_INVALIDA };

  const unidade = await db.unidade.findUnique({
    where: { id: unidadeId },
    select: { id: true, nome: true },
  });
  if (!unidade) return { erro: MENSAGENS_ESCALA.UNIDADE_INEXISTENTE };

  const escala = await db.escala.findUnique({
    where: { unidadeId_ano_mes: { unidadeId, ...mesDoDia } },
    select: {
      plantoes: {
        where: { data },
        select: {
          turno: true,
          status: true,
          motivo: true,
          usuario: { select: { id: true, nome: true } },
        },
      },
    },
  });
  if (!escala) return { unidade, escala: false, turnos: [] };

  const turnos = TURNOS.map((turno) => {
    const vagas = escala.plantoes.filter((p) => p.turno === turno);
    const livres = vagas.filter((p) => p.status === "LIVRE");
    return {
      turno,
      pessoas: vagas
        .filter((p) => p.status === "OCUPADO" && p.usuario)
        .map((p) => ({ id: p.usuario.id, nome: p.usuario.nome }))
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
      vagasLivres: livres.length,
      motivo: livres.find((p) => p.motivo)?.motivo ?? null,
    };
  });
  return { unidade, escala: true, turnos };
}
