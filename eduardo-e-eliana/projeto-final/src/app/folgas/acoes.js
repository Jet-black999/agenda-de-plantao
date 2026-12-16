"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { aprovarPedido, cadastrarFolga, pedirFolga, recusarPedido } from "@/lib/folgas";
import { usuarioAtual } from "@/lib/sessao";

const SESSAO_TERMINOU = { erro: "Sua sessão terminou. Entre de novo." };

/** O gestor cadastra a folga; a permissão é conferida em cadastrarFolga (RN14). */
export async function cadastrarFolgaAcao(_estado, formData) {
  const usuario = await usuarioAtual();
  if (!usuario) return SESSAO_TERMINOU;
  const funcionarioId = Number(formData.get("funcionarioId"));
  const data = String(formData.get("data") ?? "");
  const resultado = await cadastrarFolga(db, usuario, { funcionarioId, data });
  if (resultado.ok) refresh();
  return { ...resultado, funcionarioId: resultado.ok ? "" : String(funcionarioId || ""), data: resultado.ok ? "" : data };
}

/**
 * O funcionário pede folga. Só a data é lida do formulário: o dono é o
 * usuário da sessão (D-12), e não há motivo (D-03).
 */
export async function pedirFolgaAcao(_estado, formData) {
  const usuario = await usuarioAtual();
  if (!usuario) return SESSAO_TERMINOU;
  const data = String(formData.get("data") ?? "");
  const resultado = await pedirFolga(db, usuario, { data });
  if (resultado.ok) refresh();
  return { ...resultado, data: resultado.ok ? "" : data };
}

/** @param {{ folgaId: number, decisao: "APROVAR" | "RECUSAR" }} pedido */
export async function decidirPedidoAcao({ folgaId, decisao } = {}) {
  const usuario = await usuarioAtual();
  if (!usuario) return SESSAO_TERMINOU;
  const decidir = decisao === "APROVAR" ? aprovarPedido : decisao === "RECUSAR" ? recusarPedido : null;
  if (!decidir) return { erro: "Ação não permitida." };
  const resultado = await decidir(db, usuario, Number(folgaId));
  if (resultado.ok) refresh();
  return resultado;
}
