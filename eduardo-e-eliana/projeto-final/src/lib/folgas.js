// Folgas no banco (tarefa 16; a tarefa 18 acrescenta o pedido e a decisão).
// Permissão conferida com pode(...) antes de ler ou gravar (RN14).

import { MESES, MOTIVOS } from "@/app/escala/formatos";
import { ajustarDia } from "@/dominio/ajustarDia";
import { diasDoMes, hojeEmBrasilia, podePedirFolga } from "@/dominio/datas";
import { pedidoRepetido, podeDecidirPedido } from "@/dominio/folgas";
import { pode } from "./permissoes.js";

export const MENSAGENS_FOLGAS = {
  SEM_PERMISSAO_CADASTRAR: "Você não pode cadastrar folga para esta pessoa.",
  SEM_PERMISSAO_VER: "Você não pode ver as folgas desta unidade.",
  DATA_INVALIDA: "Data inválida.",
};

/** "2026-01-20" → "20/01/2026" */
const dataCurta = (data) => data.split("-").reverse().join("/");

/** A data é AAAA-MM-DD e existe no calendário. */
export function dataValida(data) {
  if (typeof data !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  const [ano, mes] = data.split("-").map(Number);
  return mes >= 1 && mes <= 12 && diasDoMes(ano, mes).includes(data);
}

/**
 * Ajusta o dia `data` da escala da unidade depois que a folga do funcionário
 * passou a valer (RN11, D-09, D-20). Deve rodar dentro da mesma transação que
 * grava a folga, com a folga já gravada como APROVADA.
 *
 * @returns {Promise<{ escala: false } | { escala: true, saiu: false }
 *   | { escala: true, saiu: true, substitutoId: number|null, motivo: string|null }>}
 */
export async function ajustarEscalaDoDia(tx, { unidadeId, usuarioId, data }) {
  const [ano, mes] = data.split("-").map(Number);
  const escala = await tx.escala.findUnique({
    where: { unidadeId_ano_mes: { unidadeId, ano, mes } },
    include: { plantoes: { orderBy: { id: "asc" } } },
  });
  if (!escala) return { escala: false };

  const funcionarios = await tx.usuario.findMany({
    where: { perfil: "FUNCIONARIO", unidadeId },
    orderBy: { id: "asc" },
    select: { id: true, ativo: true },
  });
  const folgas = await tx.folga.findMany({
    where: {
      status: "APROVADA",
      data: { startsWith: `${data.slice(0, 8)}` },
      usuario: { unidadeId },
    },
    select: { usuarioId: true, data: true },
  });

  const plantoes = escala.plantoes.map((p) => ({
    data: p.data, turno: p.turno, funcionarioId: p.usuarioId, status: p.status, motivo: p.motivo,
  }));
  const ajustada = ajustarDia(
    {
      ano, mes, plantoes, funcionarios,
      folgasAprovadas: folgas.map((f) => ({ funcionarioId: f.usuarioId, data: f.data })),
    },
    data,
    usuarioId,
  );

  // ajustarDia devolve os plantões na mesma ordem e troca só o objeto da vaga.
  const indice = ajustada.plantoes.findIndex((p, i) => p !== plantoes[i]);
  if (indice === -1) return { escala: true, saiu: false };
  const nova = ajustada.plantoes[indice];
  await tx.plantao.update({
    where: { id: escala.plantoes[indice].id },
    data: { usuarioId: nova.funcionarioId, status: nova.status, motivo: nova.motivo },
  });
  return { escala: true, saiu: true, substitutoId: nova.funcionarioId, motivo: nova.motivo };
}

/** Texto que descreve o efeito do ajuste na escala, para as mensagens. */
export async function descreverAjuste(db, ajuste, { nome, data }) {
  const [, mes] = data.split("-").map(Number);
  if (!ajuste.escala) return `A folga vale na próxima geração da escala de ${MESES[mes - 1]}.`;
  if (!ajuste.saiu) return "A pessoa não tinha plantão nesse dia, e a escala não mudou.";
  if (ajuste.substitutoId == null) {
    return `Ninguém pôde substituir ${nome}, e a vaga ficou livre (${MOTIVOS[ajuste.motivo]}).`;
  }
  const substituto = await db.usuario.findUnique({ where: { id: ajuste.substitutoId }, select: { nome: true } });
  return `Na escala do dia, ${substituto.nome} entrou no lugar de ${nome}.`;
}

/**
 * O gestor cadastra a folga de um funcionário da própria unidade. Ela já entra
 * como APROVADA (origem CADASTRADA_GESTOR) e, se o mês tem escala, o dia é
 * ajustado na mesma transação (4.5, RN11, D-20).
 */
export async function cadastrarFolga(db, usuario, { funcionarioId, data }) {
  const funcionario = Number.isInteger(Number(funcionarioId))
    ? await db.usuario.findUnique({ where: { id: Number(funcionarioId) } })
    : null;
  if (
    !funcionario ||
    funcionario.perfil !== "FUNCIONARIO" ||
    !pode(usuario, "CADASTRAR_FUNCIONARIOS_E_FOLGAS", { unidadeId: funcionario.unidadeId })
  ) {
    return { erro: MENSAGENS_FOLGAS.SEM_PERMISSAO_CADASTRAR };
  }
  if (!dataValida(data)) return { erro: MENSAGENS_FOLGAS.DATA_INVALIDA };
  if (!funcionario.ativo) {
    return {
      erro: `O cadastro de ${funcionario.nome} está desativado. Reative-o antes de cadastrar a folga.`,
    };
  }

  const resultado = await db.$transaction(async (tx) => {
    // Conferência e gravação juntas, como na D-19 do pedido.
    const existentes = await tx.folga.findMany({
      where: { usuarioId: funcionario.id, data, status: { in: ["APROVADA", "PENDENTE"] } },
      select: { status: true },
    });
    if (existentes.some((f) => f.status === "APROVADA")) {
      return { erro: `${funcionario.nome} já tem folga aprovada em ${dataCurta(data)}.` };
    }
    if (existentes.some((f) => f.status === "PENDENTE")) {
      return { erro: `${funcionario.nome} já pediu folga em ${dataCurta(data)}. Aprove ou recuse o pedido.` };
    }
    await tx.folga.create({
      data: { usuarioId: funcionario.id, data, origem: "CADASTRADA_GESTOR", status: "APROVADA" },
    });
    const ajuste = await ajustarEscalaDoDia(tx, {
      unidadeId: funcionario.unidadeId,
      usuarioId: funcionario.id,
      data,
    });
    return { ajuste };
  });
  if (resultado.erro) return resultado;

  const efeito = await descreverAjuste(db, resultado.ajuste, { nome: funcionario.nome, data });
  return {
    ok: true,
    mensagem: `Folga de ${funcionario.nome} cadastrada para ${dataCurta(data)}. ${efeito}`,
  };
}

/**
 * Folgas da unidade do gestor, da mais antiga para a mais nova. Só o nome do
 * funcionário, sem CPF nem contato (D-16).
 */
export async function listarFolgasDaUnidade(db, usuario) {
  if (usuario.perfil !== "GESTOR" || usuario.unidadeId == null) {
    return { erro: MENSAGENS_FOLGAS.SEM_PERMISSAO_VER };
  }
  const folgas = await db.folga.findMany({
    where: { usuario: { unidadeId: usuario.unidadeId, perfil: "FUNCIONARIO" } },
    orderBy: [{ data: "asc" }, { id: "asc" }],
    select: { id: true, usuarioId: true, data: true, origem: true, status: true, usuario: { select: { nome: true } } },
  });
  return {
    folgas: folgas.map((f) => ({
      id: f.id, funcionarioId: f.usuarioId, nome: f.usuario.nome, data: f.data, origem: f.origem, status: f.status,
    })),
  };
}

// ------------------------------------------------- pedido de folga (tarefa 18)

export const MENSAGENS_PEDIDOS = {
  NAO_PERMITIDA: "Ação não permitida.",
  ANTECEDENCIA: "A folga precisa ser pedida com 7 dias de antecedência.",
  REPETIDO: "Você já tem um pedido pendente ou uma folga aprovada neste dia.",
  DATA_INVALIDA: "Informe uma data válida.",
  JA_DECIDIDO: "Este pedido já foi decidido.",
  NAO_ENCONTRADO: "Pedido não encontrado.",
  FALHA_APROVAR: "Não foi possível aprovar o pedido. Tente de novo.",
};

/**
 * O funcionário pede folga para si (RN9; plan 2.3.1). Só a data vem do
 * formulário: o dono é o usuário da sessão (D-12) e não há motivo (D-03).
 * @param {{ agora?: Date }} [relogio]  para fixar "hoje" nos testes
 */
export async function pedirFolga(db, usuario, { data }, { agora = new Date() } = {}) {
  if (!pode(usuario, "PEDIR_FOLGA")) return { erro: MENSAGENS_PEDIDOS.NAO_PERMITIDA };
  if (!dataValida(data)) return { erro: MENSAGENS_PEDIDOS.DATA_INVALIDA };
  if (!podePedirFolga(data, hojeEmBrasilia(agora))) return { erro: MENSAGENS_PEDIDOS.ANTECEDENCIA };

  // D-19: a conferência do repetido e a gravação na mesma transação.
  return db.$transaction(async (tx) => {
    const doDia = await tx.folga.findMany({
      where: { usuarioId: usuario.id, data },
      select: { data: true, status: true },
    });
    if (pedidoRepetido(doDia, data)) return { erro: MENSAGENS_PEDIDOS.REPETIDO };
    await tx.folga.create({ data: { usuarioId: usuario.id, data, origem: "PEDIDA", status: "PENDENTE" } });
    return {
      ok: true,
      mensagem: `Pedido de folga para ${dataCurta(data)} enviado. Ele fica pendente até o gestor decidir.`,
    };
  });
}

/**
 * FUNCIONARIO: as próprias folgas (pedidas ou cadastradas pelo gestor).
 * GESTOR: as folgas da unidade, só com o nome (D-14, D-16). ADMIN: nada (D-15).
 */
export async function listarPedidos(db, usuario) {
  if (usuario.perfil === "GESTOR") {
    const { folgas, erro } = await listarFolgasDaUnidade(db, usuario);
    return erro ? { erro: MENSAGENS_PEDIDOS.NAO_PERMITIDA } : { pedidos: folgas };
  }
  if (usuario.perfil !== "FUNCIONARIO") return { erro: MENSAGENS_PEDIDOS.NAO_PERMITIDA };
  const pedidos = await db.folga.findMany({
    where: { usuarioId: usuario.id },
    orderBy: [{ data: "asc" }, { id: "asc" }],
    select: { id: true, data: true, origem: true, status: true },
  });
  return { pedidos };
}

/**
 * Lê o pedido e confere quem decide (D-11, D-13): a unidade é a do
 * funcionário dono da folga, lida do banco.
 */
async function pedidoParaDecidir(db, usuario, folgaId) {
  // Só o GESTOR decide (D-15): os outros são recusados sem ler nada.
  if (usuario.perfil !== "GESTOR") return { erro: MENSAGENS_PEDIDOS.NAO_PERMITIDA };
  const id = Number(folgaId);
  const folga = Number.isInteger(id)
    ? await db.folga.findUnique({
        where: { id },
        include: { usuario: { select: { id: true, nome: true, unidadeId: true } } },
      })
    : null;
  if (!folga) return { erro: MENSAGENS_PEDIDOS.NAO_ENCONTRADO };
  if (!pode(usuario, "DECIDIR_FOLGA", { unidadeId: folga.usuario.unidadeId })) {
    return { erro: MENSAGENS_PEDIDOS.NAO_PERMITIDA };
  }
  if (!podeDecidirPedido(folga)) return { erro: MENSAGENS_PEDIDOS.JA_DECIDIDO };
  return { folga };
}

// Muda o status só se o pedido ainda estiver pendente: dois cliques
// simultâneos não decidem o mesmo pedido duas vezes.
async function mudarStatus(tx, folgaId, status) {
  const { count } = await tx.folga.updateMany({ where: { id: folgaId, status: "PENDENTE" }, data: { status } });
  return count === 1;
}

/** O gestor recusa o pedido; a escala não é tocada (plan 2.3.2). */
export async function recusarPedido(db, usuario, folgaId) {
  const { folga, erro } = await pedidoParaDecidir(db, usuario, folgaId);
  if (erro) return { erro };
  if (!(await mudarStatus(db, folga.id, "RECUSADA"))) return { erro: MENSAGENS_PEDIDOS.JA_DECIDIDO };
  return { ok: true, mensagem: `Pedido de ${folga.usuario.nome} para ${dataCurta(folga.data)} recusado.` };
}

/**
 * O gestor aprova o pedido. Com escala no mês, o dia é ajustado na mesma
 * transação (plan 2.3.3, D-20). A antecedência não é conferida de novo (D-21).
 * @param {{ ajustar?: typeof ajustarEscalaDoDia }} [opcoes]  para simular falha nos testes
 */
export async function aprovarPedido(db, usuario, folgaId, { ajustar = ajustarEscalaDoDia } = {}) {
  const { folga, erro } = await pedidoParaDecidir(db, usuario, folgaId);
  if (erro) return { erro };

  let resultado;
  try {
    resultado = await db.$transaction(async (tx) => {
      if (!(await mudarStatus(tx, folga.id, "APROVADA"))) return { erro: MENSAGENS_PEDIDOS.JA_DECIDIDO };
      const ajuste = await ajustar(tx, {
        unidadeId: folga.usuario.unidadeId,
        usuarioId: folga.usuario.id,
        data: folga.data,
      });
      return { ajuste };
    });
  } catch {
    // D-25: a mensagem não leva dados pessoais.
    return { erro: MENSAGENS_PEDIDOS.FALHA_APROVAR };
  }
  if (resultado.erro) return resultado;

  const efeito = await descreverAjuste(db, resultado.ajuste, { nome: folga.usuario.nome, data: folga.data });
  return {
    ok: true,
    mensagem: `Pedido de ${folga.usuario.nome} para ${dataCurta(folga.data)} aprovado. ${efeito}`,
  };
}
