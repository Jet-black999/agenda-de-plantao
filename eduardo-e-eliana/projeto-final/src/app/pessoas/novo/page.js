import { Suspense } from "react";
import { redirect } from "next/navigation";
import Cabecalho from "@/app/componentes/Cabecalho";
import estilos from "@/app/componentes/cadastro.module.css";
import { db } from "@/lib/db";
import { usuarioAtual } from "@/lib/sessao";
import FormularioPessoa from "../FormularioPessoa";

export const metadata = { title: "Novo cadastro · Agenda de plantão" };

export default function PaginaNovaPessoa() {
  return (
    <Suspense fallback={<p className={estilos.carregando}>Carregando…</p>}>
      <ConteudoNovaPessoa />
    </Suspense>
  );
}

async function ConteudoNovaPessoa() {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/login");
  // O ADMIN cadastra gestores; o GESTOR, funcionários da própria unidade.
  if (usuario.perfil === "FUNCIONARIO") redirect("/escala");
  const admin = usuario.perfil === "ADMIN";
  const unidades = admin
    ? await db.unidade.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } })
    : undefined;

  return (
    <>
      <Cabecalho usuario={usuario} atual="/pessoas" />
      <main className={estilos.paginaEstreita}>
        <h1 className={estilos.titulo}>{admin ? "Novo gestor" : "Novo funcionário"}</h1>
        <FormularioPessoa pessoa={null} perfil={admin ? "GESTOR" : "FUNCIONARIO"} unidades={unidades} />
      </main>
    </>
  );
}
