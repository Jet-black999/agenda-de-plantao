// Login e sessão (tarefa 12 do plano; design.md, "Preocupações transversais").
// O cookie guarda só o id do usuário e o vencimento, assinados com HMAC-SHA256.
// Ele é httpOnly, então o JavaScript da página não consegue lê-lo.

import { createHmac, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { db } from "./db.js";

export const NOME_COOKIE = "sessao";
export const DURACAO_SESSAO_MS = 8 * 60 * 60 * 1000; // uma jornada de trabalho

// Hash de uma senha qualquer, usado quando o login não existe: assim a
// resposta demora o mesmo tanto, e o tempo não revela quais logins existem.
const HASH_FALSO = bcrypt.hashSync("senha-que-ninguem-usa", 10);

function assinar(conteudo, segredo) {
  return createHmac("sha256", segredo).update(conteudo).digest("base64url");
}

/**
 * Cria o token da sessão: dados em base64url, um ponto e a assinatura.
 * @param {number} usuarioId
 * @param {string} segredo
 * @param {number} agora  milissegundos (Date.now())
 * @returns {string}
 */
export function assinarSessao(usuarioId, segredo, agora) {
  const dados = { u: usuarioId, exp: agora + DURACAO_SESSAO_MS };
  const conteudo = Buffer.from(JSON.stringify(dados)).toString("base64url");
  return `${conteudo}.${assinar(conteudo, segredo)}`;
}

/**
 * Confere a assinatura e o vencimento do token.
 * @returns {{ usuarioId: number } | null}  null se inválido ou vencido
 */
export function lerSessao(token, segredo, agora) {
  if (typeof token !== "string") return null;
  const partes = token.split(".");
  if (partes.length !== 2) return null;
  const [conteudo, assinatura] = partes;

  const esperada = Buffer.from(assinar(conteudo, segredo));
  const recebida = Buffer.from(assinatura);
  if (recebida.length !== esperada.length || !timingSafeEqual(recebida, esperada)) {
    return null;
  }

  try {
    const dados = JSON.parse(Buffer.from(conteudo, "base64url").toString("utf8"));
    if (!Number.isInteger(dados.u) || !(agora < dados.exp)) return null;
    return { usuarioId: dados.u };
  } catch {
    return null;
  }
}

// Mensagens do protótipo (Main.dc.html, entrar()).
export const MENSAGENS_LOGIN = {
  VAZIO: "Informe o usuário e a senha.",
  INCORRETO: "Usuário ou senha incorretos.",
  DESATIVADO: "Este cadastro está desativado. Fale com o gestor da sua unidade.",
};

/**
 * Confere login e senha. O login não diferencia maiúsculas. O cadastro
 * desativado só é revelado a quem acertou a senha.
 * @returns {Promise<
 *   { usuario: { id: number, nome: string, perfil: string, unidadeId: number|null } }
 *   | { erro: "VAZIO" | "INCORRETO" | "DESATIVADO" }
 * >}
 */
export async function verificarCredenciais(cliente, login, senha) {
  const loginNormalizado = String(login ?? "").trim().toLowerCase();
  if (!loginNormalizado || !senha) return { erro: "VAZIO" };

  const usuario = await cliente.usuario.findUnique({ where: { login: loginNormalizado } });
  const confere = await bcrypt.compare(senha, usuario?.senhaHash ?? HASH_FALSO);
  if (!usuario || !confere) return { erro: "INCORRETO" };
  if (!usuario.ativo) return { erro: "DESATIVADO" };

  return {
    usuario: {
      id: usuario.id,
      nome: usuario.nome,
      perfil: usuario.perfil,
      unidadeId: usuario.unidadeId,
    },
  };
}

// O segredo vem de SESSAO_SEGREDO. Em desenvolvimento, sem a variável, usa um
// valor fixo, que não protege nada; em produção, a variável é obrigatória.
function segredo() {
  const valor = process.env.SESSAO_SEGREDO;
  if (valor && valor.length >= 32) return valor;
  if (process.env.NODE_ENV === "production") {
    throw new Error("Defina SESSAO_SEGREDO com pelo menos 32 caracteres.");
  }
  return "segredo-so-de-desenvolvimento-nao-use-em-producao";
}

// ---- Funções do servidor (usam o cookie da requisição) ----

/** Grava o cookie da sessão. Chamar só de uma server action. */
export async function criarSessao(usuarioId) {
  const agora = Date.now();
  (await cookies()).set(NOME_COOKIE, assinarSessao(usuarioId, segredo(), agora), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(agora + DURACAO_SESSAO_MS),
  });
}

/** Apaga o cookie da sessão (logout). */
export async function encerrarSessao() {
  (await cookies()).delete(NOME_COOKIE);
}

/**
 * Devolve o usuário logado, ou null. Relê o banco a cada chamada: quem foi
 * desativado perde o acesso na hora, mesmo com o cookie ainda válido.
 * @returns {Promise<{ id: number, nome: string, perfil: string, unidadeId: number|null } | null>}
 */
export async function usuarioAtual() {
  const token = (await cookies()).get(NOME_COOKIE)?.value;
  // Com cacheComponents, ler a hora exige avisar o Next que o resultado é da
  // requisição, e não do HTML pré-renderizado (docs: functions/io.md).
  await io();
  const sessao = lerSessao(token, segredo(), Date.now());
  if (!sessao) return null;
  const usuario = await db.usuario.findUnique({
    where: { id: sessao.usuarioId },
    select: { id: true, nome: true, perfil: true, unidadeId: true, ativo: true },
  });
  if (!usuario?.ativo) return null;
  const { ativo: _ativo, ...semAtivo } = usuario;
  return semAtivo;
}
