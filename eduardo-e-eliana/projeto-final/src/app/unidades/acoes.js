"use server";

import { refresh } from "next/cache";
import { excluirUnidade, salvarUnidade } from "@/lib/cadastros";
import { db } from "@/lib/db";
import { usuarioAtual } from "@/lib/sessao";

const SESSAO_TERMINOU = { erro: "Sua sessão terminou. Entre de novo." };

/** Cria ou renomeia uma unidade. A permissão é conferida em salvarUnidade (RN14). */
export async function salvarUnidadeAcao(_estado, formData) {
  const usuario = await usuarioAtual();
  if (!usuario) return SESSAO_TERMINOU;
  const id = formData.get("id");
  const nome = String(formData.get("nome") ?? "");
  const resultado = await salvarUnidade(db, usuario, { id: id ? Number(id) : undefined, nome });
  if (resultado.ok) refresh();
  return { ...resultado, nome: resultado.ok ? "" : nome };
}

export async function excluirUnidadeAcao(id) {
  const usuario = await usuarioAtual();
  if (!usuario) return SESSAO_TERMINOU;
  const resultado = await excluirUnidade(db, usuario, Number(id));
  if (resultado.ok) refresh();
  return resultado;
}
