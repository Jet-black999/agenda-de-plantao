// Quem pode fazer o quê (design.md, seção "Permissões"; RN14 da spec).
// Função pura: o servidor chama pode(...) antes de qualquer ação. Esconder um
// botão na tela não basta.

const mesmaUnidade = (usuario, alvo) =>
  alvo?.unidadeId != null && usuario.unidadeId === alvo.unidadeId;

// Uma regra por ação da tabela de permissões. Ação fora da tabela é recusada.
const REGRAS = {
  // Gerar a escala: ADMIN em qualquer unidade; GESTOR só na própria.
  GERAR_ESCALA: (usuario, alvo) =>
    usuario.perfil === "ADMIN" ||
    (usuario.perfil === "GESTOR" && mesmaUnidade(usuario, alvo)),

  // Consultar a escala: ADMIN em qualquer unidade; GESTOR e FUNCIONARIO só na própria.
  CONSULTAR_ESCALA: (usuario, alvo) =>
    usuario.perfil === "ADMIN" ||
    (["GESTOR", "FUNCIONARIO"].includes(usuario.perfil) && mesmaUnidade(usuario, alvo)),

  // Cadastrar unidades e gestores: só ADMIN.
  CADASTRAR_UNIDADES_E_GESTORES: (usuario) => usuario.perfil === "ADMIN",

  // Cadastrar funcionários e folgas: só GESTOR, e só da própria unidade.
  CADASTRAR_FUNCIONARIOS_E_FOLGAS: (usuario, alvo) =>
    usuario.perfil === "GESTOR" && mesmaUnidade(usuario, alvo),

  // Pedir folga: só FUNCIONARIO, para si mesmo (RN9). Quem pede é o usuário
  // da sessão, então não há alvo.
  PEDIR_FOLGA: (usuario) => usuario.perfil === "FUNCIONARIO",

  // Aprovar ou recusar pedidos: só GESTOR da unidade do funcionário (RN10).
  DECIDIR_FOLGA: (usuario, alvo) =>
    usuario.perfil === "GESTOR" && mesmaUnidade(usuario, alvo),

  // Ver CPF, e-mail e telefone de outra pessoa (o alvo é a pessoa): ADMIN de
  // qualquer uma; GESTOR só dos funcionários da própria unidade (5.3 a 5.6).
  VER_DADOS_PESSOAIS: (usuario, alvo) =>
    usuario.perfil === "ADMIN" ||
    (usuario.perfil === "GESTOR" &&
      alvo?.perfil === "FUNCIONARIO" &&
      mesmaUnidade(usuario, alvo)),

  // Ver os próprios dados: todo perfil (5.5).
  VER_PROPRIOS_DADOS: () => true,
};

/**
 * Diz se o usuário pode executar a ação sobre o alvo.
 *
 * @param {{ id: number, perfil: "ADMIN"|"GESTOR"|"FUNCIONARIO", unidadeId: string|number|null }} usuario
 * @param {string} acao   uma das chaves de REGRAS
 * @param {object} [alvo] { unidadeId } nas ações sobre uma unidade
 * @returns {boolean}
 */
export function pode(usuario, acao, alvo) {
  // Object.hasOwn: só as regras da tabela, nunca nomes herdados como
  // "constructor". E só true conta como permissão.
  if (!Object.hasOwn(REGRAS, acao)) return false;
  return REGRAS[acao](usuario, alvo) === true;
}
