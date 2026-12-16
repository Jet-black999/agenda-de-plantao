"use client";

import { useActionState } from "react";
import Link from "next/link";
import estilos from "@/app/componentes/cadastro.module.css";
import { salvarPessoaAcao } from "./acoes";

function Campo({ nome, rotulo, erros, valor, dica, ...resto }) {
  const erro = erros?.[nome];
  const descricao = [dica && `${nome}-dica`, `${nome}-erro`].filter(Boolean).join(" ");
  return (
    <div className={estilos.campo}>
      <label htmlFor={nome}>{rotulo}</label>
      <input
        id={nome}
        name={nome}
        defaultValue={valor ?? ""}
        aria-invalid={Boolean(erro)}
        aria-describedby={descricao}
        {...resto}
      />
      {dica && (
        <span id={`${nome}-dica`} className={estilos.dica}>
          {dica}
        </span>
      )}
      <span id={`${nome}-erro`} className={estilos.erroCampo}>
        {erro}
      </span>
    </div>
  );
}

/**
 * Formulário de gestor (ADMIN) ou funcionário (GESTOR), novo ou edição.
 * @param {{ pessoa: object|null, perfil: "GESTOR"|"FUNCIONARIO", unidades?: {id:number,nome:string}[] }} props
 */
export default function FormularioPessoa({ pessoa, perfil, unidades }) {
  const [estado, acao, enviando] = useActionState(salvarPessoaAcao, undefined);
  const valores = estado?.valores ?? pessoa ?? {};
  const erros = estado?.erros;
  const novo = !pessoa;
  // A chave remonta os campos com os valores devolvidos pelo servidor.
  const chave = JSON.stringify(estado?.valores ?? null);

  return (
    <form action={acao} className={estilos.formulario} noValidate key={chave}>
      {pessoa && <input type="hidden" name="id" value={pessoa.id} />}
      <input type="hidden" name="perfil" value={perfil} />

      {estado?.erro && (
        <p className={estilos.avisoErro} role="alert">
          {estado.erro}
        </p>
      )}
      {erros && (
        <p className={estilos.avisoErro} role="alert">
          Confira os campos marcados.
        </p>
      )}

      <Campo nome="nome" rotulo="Nome completo" erros={erros} valor={valores.nome} autoComplete="off" />
      <Campo nome="cpf" rotulo="CPF" erros={erros} valor={valores.cpf} inputMode="numeric" dica="Com ou sem pontos e traço." />
      <Campo nome="email" rotulo="E-mail" erros={erros} valor={valores.email} type="email" autoComplete="off" />
      <Campo nome="telefone" rotulo="Telefone" erros={erros} valor={valores.telefone} type="tel" dica="Com DDD." />
      <Campo nome="login" rotulo="Usuário de acesso" erros={erros} valor={valores.login} autoCapitalize="none" autoComplete="off" />
      {novo && (
        <Campo nome="senha" rotulo="Senha inicial" erros={erros} type="password" autoComplete="new-password" dica="Pelo menos 4 caracteres." />
      )}

      {perfil === "GESTOR" && (
        <div className={estilos.campo}>
          <label htmlFor="unidadeId">Unidade</label>
          <select
            id="unidadeId"
            name="unidadeId"
            defaultValue={valores.unidadeId ?? ""}
            aria-invalid={Boolean(erros?.unidade)}
            aria-describedby="unidade-erro"
          >
            <option value="">Escolha a unidade</option>
            {unidades?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nome}
              </option>
            ))}
          </select>
          <span id="unidade-erro" className={estilos.erroCampo}>
            {erros?.unidade}
          </span>
        </div>
      )}

      <div className={estilos.botoesFormulario}>
        <button type="submit" className={estilos.botaoPrimario} disabled={enviando}>
          {enviando ? "Salvando…" : novo ? "Cadastrar" : "Salvar alterações"}
        </button>
        <Link href="/pessoas" className={estilos.botaoSecundario}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
