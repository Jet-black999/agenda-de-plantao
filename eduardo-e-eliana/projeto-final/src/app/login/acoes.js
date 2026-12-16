"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import {
  criarSessao,
  encerrarSessao,
  MENSAGENS_LOGIN,
  verificarCredenciais,
} from "@/lib/sessao";

/**
 * Ação do formulário de login (useActionState).
 * @returns {Promise<{ erro: string, usuario: string }>} só quando o login falha
 */
export async function entrar(_estadoAnterior, formData) {
  const login = String(formData.get("usuario") ?? "");
  const senha = String(formData.get("senha") ?? "");

  const resultado = await verificarCredenciais(db, login, senha);
  if (resultado.erro) {
    // Devolve o usuário digitado para o campo não ficar vazio; a senha, nunca.
    return { erro: MENSAGENS_LOGIN[resultado.erro], usuario: login };
  }

  await criarSessao(resultado.usuario.id);
  redirect("/escala");
}

export async function sair() {
  await encerrarSessao();
  redirect("/login");
}
