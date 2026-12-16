import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import Cabecalho from "@/app/componentes/Cabecalho";
import { somarDias } from "@/dominio/datas";
import { db } from "@/lib/db";
import { buscarDia } from "@/lib/escala";
import { usuarioAtual } from "@/lib/sessao";
import { dataPorExtenso, MOTIVOS, NOMES_TURNO } from "../formatos";
import estilos from "./dia.module.css";

export const metadata = { title: "Dia da escala · Agenda de plantão" };

// Sem generateStaticParams, a data é dado da requisição: com cacheComponents,
// o acesso aos params fica dentro de um Suspense (docs: dynamic-routes.md).
export default function PaginaDia({ params, searchParams }) {
  return (
    <Suspense fallback={<p className={estilos.carregando}>Carregando o dia…</p>}>
      <ConteudoDia params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ConteudoDia({ params, searchParams }) {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/login");

  const { data } = await params;
  const busca = await searchParams;

  // O administrador vê o dia de qualquer unidade (?unidade=); os outros, o da
  // própria. Quem pode ver é decidido no servidor, por buscarDia.
  let unidadeId = usuario.unidadeId;
  if (usuario.perfil === "ADMIN") {
    unidadeId =
      Number(busca.unidade) ||
      (await db.unidade.findFirst({ orderBy: { nome: "asc" }, select: { id: true } }))?.id;
  }

  const dia = await buscarDia(db, usuario, { unidadeId, data });
  const sufixo = usuario.perfil === "ADMIN" && unidadeId ? `?unidade=${unidadeId}` : "";
  const linkMes = (d) =>
    `/escala?mes=${d.slice(0, 7)}${usuario.perfil === "ADMIN" ? `&unidade=${unidadeId}` : ""}`;

  if (dia.erro) {
    return (
      <>
        <Cabecalho usuario={usuario} atual="/escala" />
        <main className={estilos.pagina}>
          <p role="alert">{dia.erro}</p>
          <p className={estilos.voltar}>
            <Link href="/escala">← Voltar para a escala</Link>
          </p>
        </main>
      </>
    );
  }

  const ano = data.slice(0, 4);
  const anterior = somarDias(data, -1);
  const seguinte = somarDias(data, 1);

  return (
    <>
      <Cabecalho usuario={usuario} unidadeNome={dia.unidade.nome} atual="/escala" />
      <main className={estilos.pagina}>
        <p className={estilos.voltar}>
          <Link href={linkMes(data)}>← Voltar para o mês</Link>
        </p>
        <div className={estilos.topo}>
          <div>
            <h1 className={estilos.titulo}>
              {dataPorExtenso(data).replace(/^./, (c) => c.toUpperCase())} de {ano}
            </h1>
            <p className={estilos.subtitulo}>{dia.unidade.nome}</p>
          </div>
          <nav aria-label="Dia" className={estilos.navDia}>
            <Link href={`/escala/${anterior}${sufixo}`} className={estilos.botao}>
              ← Dia anterior
            </Link>
            <Link href={`/escala/${seguinte}${sufixo}`} className={estilos.botao}>
              Dia seguinte →
            </Link>
          </nav>
        </div>

        {!dia.escala ? (
          <p className={estilos.vazio}>A escala deste mês ainda não foi gerada.</p>
        ) : (
          <div className={estilos.turnos}>
            {dia.turnos.map((t) => (
              <section
                key={t.turno}
                aria-labelledby={`turno-${t.turno}`}
                className={`${estilos.turno} ${t.vagasLivres ? estilos.incompleto : ""}`}
              >
                <h2 id={`turno-${t.turno}`}>{NOMES_TURNO[t.turno]}</h2>
                {t.vagasLivres > 0 && (
                  <p className={estilos.alerta}>
                    <strong>Turno incompleto:</strong>{" "}
                    {t.vagasLivres === 1 ? "falta 1 vaga" : `faltam ${t.vagasLivres} vagas`}
                    {t.motivo ? ` (${MOTIVOS[t.motivo]})` : ""}
                  </p>
                )}
                {t.pessoas.length > 0 ? (
                  <ul className={estilos.pessoas}>
                    {t.pessoas.map((p) => (
                      <li key={p.id}>
                        {p.nome}
                        {p.id === usuario.id && <span className={estilos.voce}>você</span>}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={estilos.ninguem}>Ninguém escalado.</p>
                )}
              </section>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
