"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { cadastrarFolga } from "@/lib/folgas";
import { usuarioAtual } from "@/lib/sessao";

/** O gestor cadastra a folga; a permissão é conferida em cadastrarFolga (RN14). */
export async function cadastrarFolgaAcao(_estado, formData) {
  const usuario = await usuarioAtual();
  if (!usuario) return { erro: "Sua sessão terminou. Entre de novo." };
  const funcionarioId = Number(formData.get("funcionarioId"));
  const data = String(formData.get("data") ?? "");
  const resultado = await cadastrarFolga(db, usuario, { funcionarioId, data });
  if (resultado.ok) refresh();
  return { ...resultado, funcionarioId: resultado.ok ? "" : String(funcionarioId || ""), data: resultado.ok ? "" : data };
}
