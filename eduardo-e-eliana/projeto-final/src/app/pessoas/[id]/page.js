import { Suspense } from "react";
import { redirect } from "next/navigation";
import Cabecalho from "@/app/componentes/Cabecalho";
import estilos from "@/app/componentes/cadastro.module.css";
import { mascaraCpf, mascaraTelefone } from "@/dominio/mascaras";
import { buscarPessoaParaEditar } from "@/lib/cadastros";
import { db } from "@/lib/db";
import { usuarioAtual } from "@/lib/sessao";
import FormularioPessoa from "../FormularioPessoa";

export const metadata = { title: "Editar cadastro · Agenda de plantão" };

export default function PaginaEditarPessoa({ params }) {
  return (
    <Suspense fallback={<p className={estilos.carregando}>Carregando…</p>}>
      <ConteudoEditarPessoa params={params} />
    </Suspense>
  );
}

async function ConteudoEditarPessoa({ params }) {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/login");
  const { id } = await params;
  const pessoa = await buscarPessoaParaEditar(db, usuario, id);

  if (!pessoa) {
    return (
      <>
        <Cabecalho usuario={usuario} atual="/pessoas" />
        <main className={estilos.paginaEstreita}>
          <h1 className={estilos.titulo}>Cadastro não encontrado</h1>
          <p className={estilos.subtitulo}>Este cadastro não existe ou você não pode editá-lo.</p>
        </main>
      </>
    );
  }

  const unidades =
    pessoa.perfil === "GESTOR"
      ? await db.unidade.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } })
      : undefined;
  const inicial = { ...pessoa, cpf: mascaraCpf(pessoa.cpf), telefone: mascaraTelefone(pessoa.telefone) };

  return (
    <>
      <Cabecalho usuario={usuario} atual="/pessoas" />
      <main className={estilos.paginaEstreita}>
        <h1 className={estilos.titulo}>Editar {pessoa.nome}</h1>
        {!pessoa.ativo && (
          <p className={estilos.avisoErro}>Este cadastro está desativado. Reative-o na lista de pessoas.</p>
        )}
        <FormularioPessoa pessoa={inicial} perfil={pessoa.perfil} unidades={unidades} />
      </main>
    </>
  );
}
