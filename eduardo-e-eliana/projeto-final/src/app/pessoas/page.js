import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import Cabecalho from "@/app/componentes/Cabecalho";
import estilos from "@/app/componentes/cadastro.module.css";
import { listarPessoas } from "@/lib/cadastros";
import { db } from "@/lib/db";
import { usuarioAtual } from "@/lib/sessao";
import PainelPessoas from "./PainelPessoas";

export const metadata = { title: "Pessoas · Agenda de plantão" };

export default function PaginaPessoas({ searchParams }) {
  return (
    <Suspense fallback={<p className={estilos.carregando}>Carregando…</p>}>
      <ConteudoPessoas searchParams={searchParams} />
    </Suspense>
  );
}

async function ConteudoPessoas({ searchParams }) {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/login");
  // ADMIN vê todos; GESTOR, os funcionários da unidade; FUNCIONARIO não entra.
  const resultado = await listarPessoas(db, usuario);
  if (resultado.erro) redirect("/escala");
  const { aviso } = await searchParams;

  const admin = usuario.perfil === "ADMIN";
  const unidadeNome = admin ? undefined : (await db.unidade.findUnique({ where: { id: usuario.unidadeId } }))?.nome;

  return (
    <>
      <Cabecalho usuario={usuario} unidadeNome={unidadeNome} atual="/pessoas" />
      <main className={estilos.pagina}>
        <div className={estilos.topo}>
          <div>
            <h1 className={estilos.titulo}>{admin ? "Pessoas" : "Funcionários"}</h1>
            <p className={estilos.subtitulo}>
              {admin
                ? "Você cadastra os gestores. Os funcionários são cadastrados pelo gestor da unidade."
                : `Funcionários da ${unidadeNome}. Para recontratar alguém, reative o cadastro antigo.`}
            </p>
          </div>
          <Link href="/pessoas/novo" className={estilos.botaoPrimario}>
            {admin ? "Novo gestor" : "Novo funcionário"}
          </Link>
        </div>
        {typeof aviso === "string" && aviso && (
          <p className={estilos.avisoOk} role="status">
            {aviso}
          </p>
        )}
        <PainelPessoas pessoas={resultado.pessoas} perfil={usuario.perfil} />
      </main>
    </>
  );
}
