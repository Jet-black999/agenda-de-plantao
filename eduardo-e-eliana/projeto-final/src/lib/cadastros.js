// Cadastros de unidades e de pessoas (tarefas 15 e 16; histórias 3 e 5).
// Toda função confere a permissão com pode(...) antes de ler ou gravar
// (RN14). Unidades e gestores: só o ADMIN. Funcionários: só o GESTOR da
// unidade. O cadastro do ADMIN não é editado por aqui.

import bcrypt from "bcryptjs";
import { normalizarCadastro, validarCadastro } from "@/dominio/cadastro";
import { pode } from "./permissoes.js";

export const MENSAGENS_CADASTROS = {
  SO_ADMIN: "Só o administrador cadastra unidades e gestores.",
  SEM_PERMISSAO_SALVAR: "Você não pode salvar esse cadastro.",
  SEM_PERMISSAO_ALTERAR: "Você não pode alterar esse cadastro.",
  SEM_PERMISSAO_VER: "Você não pode ver esses cadastros.",
  UNIDADE_INEXISTENTE: "Unidade não encontrada.",
  NOME_UNIDADE: "Informe o nome da unidade.",
  UNIDADE_REPETIDA: "Já existe uma unidade com esse nome.",
  UNIDADE_DO_GESTOR: "Escolha a unidade do gestor.",
  CPF_REPETIDO: "Este CPF já está cadastrado.",
  EMAIL_REPETIDO: "Este e-mail já está cadastrado.",
  LOGIN_REPETIDO: "Este usuário de acesso já existe.",
};

const CUSTO_BCRYPT = 10;
const porNome = (a, b) => a.nome.localeCompare(b.nome, "pt-BR");
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

const podeCadastrarUnidades = (usuario) => pode(usuario, "CADASTRAR_UNIDADES_E_GESTORES");

/** Quem pode criar, editar ou desativar o cadastro `alvo` ({ perfil, unidadeId }). */
function podeCuidarDe(usuario, alvo) {
  if (alvo.perfil === "GESTOR") return podeCadastrarUnidades(usuario);
  if (alvo.perfil === "FUNCIONARIO") {
    return pode(usuario, "CADASTRAR_FUNCIONARIOS_E_FOLGAS", { unidadeId: alvo.unidadeId });
  }
  return false;
}

// ---------------------------------------------------------------- unidades

export async function listarUnidades(db, usuario) {
  if (!podeCadastrarUnidades(usuario)) return { erro: MENSAGENS_CADASTROS.SO_ADMIN };
  const unidades = await db.unidade.findMany({
    orderBy: { id: "asc" },
    include: {
      usuarios: { select: { nome: true, perfil: true, ativo: true } },
      _count: { select: { escalas: true } },
    },
  });
  return {
    unidades: unidades.map((u) => ({
      id: u.id,
      nome: u.nome,
      funcionariosAtivos: u.usuarios.filter((p) => p.perfil === "FUNCIONARIO" && p.ativo).length,
      gestores: u.usuarios.filter((p) => p.perfil === "GESTOR" && p.ativo).sort(porNome).map((p) => p.nome),
      escalas: u._count.escalas,
    })),
  };
}

/** Cria (sem `id`) ou renomeia (com `id`) uma unidade. */
export async function salvarUnidade(db, usuario, { id, nome }) {
  if (!podeCadastrarUnidades(usuario)) return { erro: MENSAGENS_CADASTROS.SO_ADMIN };
  const limpo = String(nome ?? "").trim();
  if (limpo.length < 2) return { erros: { nome: MENSAGENS_CADASTROS.NOME_UNIDADE } };

  // SQLite não compara sem diferenciar maiúsculas; são poucas unidades.
  const unidades = await db.unidade.findMany({ select: { id: true, nome: true } });
  if (id != null && !unidades.some((u) => u.id === Number(id))) {
    return { erro: MENSAGENS_CADASTROS.UNIDADE_INEXISTENTE };
  }
  const repetida = unidades.some(
    (u) => u.id !== Number(id) && u.nome.toLocaleLowerCase("pt-BR") === limpo.toLocaleLowerCase("pt-BR"),
  );
  if (repetida) return { erros: { nome: MENSAGENS_CADASTROS.UNIDADE_REPETIDA } };

  if (id == null) {
    await db.unidade.create({ data: { nome: limpo } });
    return { ok: true, mensagem: `Unidade ${limpo} criada. Agora cadastre o gestor dela.` };
  }
  await db.unidade.update({ where: { id: Number(id) }, data: { nome: limpo } });
  return { ok: true, mensagem: `Unidade renomeada para ${limpo}.` };
}

/** RN15: só unidades sem usuários (nem desativados) e sem escalas são excluídas. */
export async function excluirUnidade(db, usuario, id) {
  if (!podeCadastrarUnidades(usuario)) return { erro: MENSAGENS_CADASTROS.SO_ADMIN };
  const unidade = await db.unidade.findUnique({
    where: { id: Number(id) },
    include: { _count: { select: { usuarios: true, escalas: true } } },
  });
  if (!unidade) return { erro: MENSAGENS_CADASTROS.UNIDADE_INEXISTENTE };

  const { usuarios, escalas } = unidade._count;
  if (usuarios || escalas) {
    const partes = [];
    if (usuarios) partes.push(plural(usuarios, "usuário", "usuários"));
    if (escalas) partes.push(plural(escalas, "escala", "escalas"));
    return {
      erro: `Não é possível excluir ${unidade.nome}: ela tem ${partes.join(" e ")}. Só unidades sem usuários e sem escalas podem ser excluídas.`,
    };
  }
  await db.unidade.delete({ where: { id: unidade.id } });
  return { ok: true, mensagem: `Unidade ${unidade.nome} excluída.` };
}

// ----------------------------------------------------------------- pessoas

/**
 * ADMIN: todos os usuários. GESTOR: os funcionários da própria unidade.
 * Os dois podem ver CPF, e-mail e telefone dessas pessoas (5.3 a 5.6).
 */
export async function listarPessoas(db, usuario) {
  let where;
  if (usuario.perfil === "ADMIN") where = {};
  else if (usuario.perfil === "GESTOR" && usuario.unidadeId != null) {
    where = { perfil: "FUNCIONARIO", unidadeId: usuario.unidadeId };
  } else return { erro: MENSAGENS_CADASTROS.SEM_PERMISSAO_VER };

  const pessoas = await db.usuario.findMany({
    where,
    select: {
      id: true, nome: true, perfil: true, unidadeId: true, cpf: true, email: true,
      telefone: true, login: true, ativo: true, unidade: { select: { nome: true } },
    },
  });
  return {
    pessoas: pessoas
      .filter((p) => pode(usuario, "VER_DADOS_PESSOAIS", p))
      .map(({ unidade, ...p }) => ({ ...p, unidade: unidade?.nome ?? null }))
      .sort(porNome),
  };
}

// CPF, e-mail e login são únicos entre todos os cadastros, desativados
// inclusive (5.2, D1). Para um CPF de cadastro desativado, quem pode ver os
// dados da pessoa recebe a sugestão de reativar.
async function conferirRepetidos(db, usuario, dados, idAtual) {
  const outros = await db.usuario.findMany({
    where: {
      id: { not: idAtual ?? -1 },
      OR: [{ cpf: dados.cpf }, { email: dados.email }, { login: dados.login }],
    },
    select: { nome: true, cpf: true, email: true, login: true, ativo: true, perfil: true, unidadeId: true },
  });
  const erros = {};
  const dupCpf = outros.find((o) => o.cpf === dados.cpf);
  if (dupCpf) {
    erros.cpf =
      !dupCpf.ativo && pode(usuario, "VER_DADOS_PESSOAIS", dupCpf)
        ? `Este CPF já está cadastrado (cadastro desativado de ${dupCpf.nome}). Reative esse cadastro em vez de criar outro.`
        : MENSAGENS_CADASTROS.CPF_REPETIDO;
  }
  if (outros.some((o) => o.email === dados.email)) erros.email = MENSAGENS_CADASTROS.EMAIL_REPETIDO;
  if (outros.some((o) => o.login === dados.login)) erros.login = MENSAGENS_CADASTROS.LOGIN_REPETIDO;
  return erros;
}

/**
 * Cria (sem `id`) ou edita (com `id`) um gestor ou funcionário.
 * No cadastro novo, `perfil` vem do formulário; na edição, do banco. O
 * funcionário fica sempre na unidade do gestor que o cadastra.
 *
 * @returns {{ ok: true, mensagem } | { erros: Record<string,string> } | { erro: string }}
 */
export async function salvarPessoa(db, usuario, formulario) {
  const novo = formulario.id == null || formulario.id === "";
  let atual = null;
  if (!novo) {
    atual = await db.usuario.findUnique({ where: { id: Number(formulario.id) } });
    if (!atual) return { erro: MENSAGENS_CADASTROS.SEM_PERMISSAO_SALVAR };
  }
  const perfil = atual?.perfil ?? formulario.perfil;
  const unidadeId =
    perfil === "GESTOR"
      ? Number(formulario.unidadeId) || null
      : (atual?.unidadeId ?? usuario.unidadeId);

  if (!podeCuidarDe(usuario, { perfil, unidadeId }) || (atual && !podeCuidarDe(usuario, atual))) {
    return { erro: MENSAGENS_CADASTROS.SEM_PERMISSAO_SALVAR };
  }

  const dados = normalizarCadastro(formulario);
  const erros = validarCadastro(formulario, { novo });
  if (perfil === "GESTOR") {
    const unidade = unidadeId && (await db.unidade.findUnique({ where: { id: unidadeId } }));
    if (!unidade) erros.unidade = MENSAGENS_CADASTROS.UNIDADE_DO_GESTOR;
  }
  const repetidos = await conferirRepetidos(db, usuario, dados, atual?.id);
  for (const [campo, mensagem] of Object.entries(repetidos)) erros[campo] ??= mensagem;
  if (Object.keys(erros).length) return { erros };

  try {
    if (novo) {
      const senhaHash = await bcrypt.hash(String(formulario.senha), CUSTO_BCRYPT);
      await db.usuario.create({ data: { ...dados, perfil, unidadeId, senhaHash } });
      return {
        ok: true,
        mensagem: `Cadastro de ${dados.nome} criado. O acesso é pelo usuário “${dados.login}”.`,
      };
    }
    await db.usuario.update({ where: { id: atual.id }, data: { ...dados, unidadeId } });
    return { ok: true, mensagem: `Cadastro de ${dados.nome} atualizado.` };
  } catch (erro) {
    // Outro cadastro com o mesmo CPF, e-mail ou login entrou entre a
    // conferência e a gravação: o índice único do banco recusa.
    if (erro?.code !== "P2002") throw erro;
    return { erros: await conferirRepetidos(db, usuario, dados, atual?.id) };
  }
}

/** Desativa ou reativa um cadastro (D1: ninguém é apagado). */
export async function alternarAtivo(db, usuario, id) {
  const alvo = await db.usuario.findUnique({ where: { id: Number(id) } });
  if (!alvo || !podeCuidarDe(usuario, alvo)) return { erro: MENSAGENS_CADASTROS.SEM_PERMISSAO_ALTERAR };
  const ativo = !alvo.ativo;
  await db.usuario.update({ where: { id: alvo.id }, data: { ativo } });
  return {
    ok: true,
    mensagem: ativo
      ? `Cadastro de ${alvo.nome} reativado. A pessoa entra nas próximas escalas geradas.`
      : `Cadastro de ${alvo.nome} desativado. As escalas já geradas não mudam; para tirar a pessoa de um mês já gerado, gere esse mês de novo.`,
  };
}

/** O cadastro para o formulário de edição, ou null se o usuário não pode editá-lo. */
export async function buscarPessoaParaEditar(db, usuario, id) {
  const numero = Number(id);
  if (!Number.isInteger(numero)) return null;
  const pessoa = await db.usuario.findUnique({
    where: { id: numero },
    select: {
      id: true, nome: true, perfil: true, unidadeId: true, cpf: true, email: true,
      telefone: true, login: true, ativo: true,
    },
  });
  if (!pessoa || !podeCuidarDe(usuario, pessoa)) return null;
  return pessoa;
}
