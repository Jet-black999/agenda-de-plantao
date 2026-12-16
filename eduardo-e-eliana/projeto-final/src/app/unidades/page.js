import { Suspense } from "react";
import { redirect } from "next/navigation";
import Cabecalho from "@/app/componentes/Cabecalho";
import estilos from "@/app/componentes/cadastro.module.css";
import { listarUnidades } from "@/lib/cadastros";
import { db } from "@/lib/db";
import { usuarioAtual } from "@/lib/sessao";
import PainelUnidades from "./PainelUnidades";

export const metadata = { title: "Unidades · Agenda de plantão" };

export default function PaginaUnidades() {
  return (
    <Suspense fallback={<p className={estilos.carregando}>Carregando…</p>}>
      <ConteudoUnidades />
    </Suspense>
  );
}

async function ConteudoUnidades() {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/login");
  const resultado = await listarUnidades(db, usuario);
  // Só o administrador cuida das unidades (3.3); os outros voltam à escala.
  if (resultado.erro) redirect("/escala");

  return (
    <>
      <Cabecalho usuario={usuario} atual="/unidades" />
      <main className={estilos.pagina}>
        <h1 className={estilos.titulo}>Unidades</h1>
        <p className={estilos.subtitulo}>
          Uma unidade só pode ser excluída se não tiver usuários nem escalas.
        </p>
        <PainelUnidades unidades={resultado.unidades} />
      </main>
    </>
  );
}
