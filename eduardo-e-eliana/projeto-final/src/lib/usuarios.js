// Dados de usuários para as telas. Dado pessoal só para quem pode ver
// (constituição, P6; tabela de permissões do design).

import { pode } from "./permissoes.js";

/**
 * Os dados do próprio usuário da sessão (5.5). Não aceita outro id: o usuário
 * vem sempre da sessão.
 * @returns {Promise<{ nome: string, cpf: string, email: string, telefone: string,
 *   login: string, perfil: string, unidade: string|null } | null>}
 */
export async function buscarMeusDados(db, usuario) {
  if (!pode(usuario, "VER_PROPRIOS_DADOS")) return null;
  const dados = await db.usuario.findUnique({
    where: { id: usuario.id },
    select: {
      nome: true,
      cpf: true,
      email: true,
      telefone: true,
      login: true,
      perfil: true,
      unidade: { select: { nome: true } },
    },
  });
  if (!dados) return null;
  const { unidade, ...resto } = dados;
  return { ...resto, unidade: unidade?.nome ?? null };
}
