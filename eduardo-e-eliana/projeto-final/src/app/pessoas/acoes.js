"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { alternarAtivo, salvarPessoa } from "@/lib/cadastros";
import { db } from "@/lib/db";
import { usuarioAtual } from "@/lib/sessao";

const SESSAO_TERMINOU = { erro: "Sua sessão terminou. Entre de novo." };
const CAMPOS = ["id", "perfil", "unidadeId", "nome", "cpf", "email", "telefone", "login", "senha"];

/**
 * Salva o formulário de pessoa. O perfil e a unidade do funcionário são
 * decididos no servidor (src/lib/cadastros.js), não pelo formulário.
 */
export async function salvarPessoaAcao(_estado, formData) {
  const usuario = await usuarioAtual();
  if (!usuario) return SESSAO_TERMINOU;
  const formulario = Object.fromEntries(CAMPOS.map((c) => [c, String(formData.get(c) ?? "")]));
  const resultado = await salvarPessoa(db, usuario, formulario);
  if (!resultado.ok) {
    // Devolve o que foi digitado, menos a senha, para o formulário não se perder.
    const { senha: _senha, ...valores } = formulario;
    return { ...resultado, valores };
  }
  redirect(`/pessoas?aviso=${encodeURIComponent(resultado.mensagem)}`);
}

export async function alternarAtivoAcao(id) {
  const usuario = await usuarioAtual();
  if (!usuario) return SESSAO_TERMINOU;
  const resultado = await alternarAtivo(db, usuario, Number(id));
  if (resultado.ok) refresh();
  return resultado;
}
