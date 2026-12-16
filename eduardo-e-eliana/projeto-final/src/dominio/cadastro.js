// Validação do formulário de pessoa (gestor ou funcionário), com as regras e
// mensagens do protótipo (Main.dc.html, validar()). RN13 e critério 5.1.
// A unicidade de CPF, e-mail e login fica no banco (src/lib/cadastros.js).

import { cpfValido, somenteDigitos } from "./cpf.js";

export const MENSAGENS_CADASTRO = {
  nome: "Informe o nome completo.",
  cpf: "CPF inválido",
  email: "Informe um e-mail válido, como nome@empresa.com.br.",
  telefone: "Informe o telefone com DDD (10 ou 11 dígitos).",
  login: "Use ao menos 3 letras ou números, sem espaços.",
  senha: "A senha precisa ter pelo menos 4 caracteres.",
};

const texto = (valor) => String(valor ?? "").trim();

/**
 * Deixa os dados no formato em que são guardados: CPF e telefone só com
 * dígitos; e-mail e login em minúsculas (o login não diferencia maiúsculas,
 * tarefa 12).
 */
export function normalizarCadastro({ nome, cpf, email, telefone, login }) {
  return {
    nome: texto(nome),
    cpf: somenteDigitos(cpf),
    email: texto(email).toLowerCase(),
    telefone: somenteDigitos(telefone),
    login: texto(login).toLowerCase(),
  };
}

/**
 * @param {object} formulario  nome, cpf, email, telefone, login e senha
 * @param {{ novo: boolean }} opcoes  a senha só é pedida no cadastro novo
 * @returns {Record<string, string>}  campo → mensagem; vazio quando está tudo certo
 */
export function validarCadastro(formulario, { novo }) {
  const dados = normalizarCadastro(formulario);
  const erros = {};
  if (dados.nome.length < 3) erros.nome = MENSAGENS_CADASTRO.nome;
  if (!cpfValido(dados.cpf)) erros.cpf = MENSAGENS_CADASTRO.cpf;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email)) erros.email = MENSAGENS_CADASTRO.email;
  if (dados.telefone.length < 10 || dados.telefone.length > 11) {
    erros.telefone = MENSAGENS_CADASTRO.telefone;
  }
  if (!/^[a-z0-9._-]{3,}$/.test(dados.login)) erros.login = MENSAGENS_CADASTRO.login;
  if (novo && String(formulario.senha ?? "").length < 4) erros.senha = MENSAGENS_CADASTRO.senha;
  return erros;
}
