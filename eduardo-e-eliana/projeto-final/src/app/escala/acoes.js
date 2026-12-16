"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { gerarEGravarEscala } from "@/lib/escala";
import { usuarioAtual } from "@/lib/sessao";

/**
 * Gera a escala do mês. O usuário vem sempre da sessão, nunca do navegador,
 * e a permissão é conferida de novo no servidor (RN14).
 * @param {{ unidadeId: number, ano: number, mes: number, confirmar?: boolean }} pedido
 */
export async function gerarEscalaAcao(pedido) {
  const usuario = await usuarioAtual();
  if (!usuario) return { erro: "Sua sessão terminou. Entre de novo." };

  const resultado = await gerarEGravarEscala(db, usuario, {
    unidadeId: Number(pedido?.unidadeId),
    ano: Number(pedido?.ano),
    mes: Number(pedido?.mes),
    confirmar: pedido?.confirmar === true,
  });
  if (resultado.ok) refresh();
  return resultado;
}
