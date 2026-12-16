import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import Cabecalho from "@/app/componentes/Cabecalho";
import { diasDoMes, hojeEmBrasilia } from "@/dominio/datas";
import { resumirMes } from "@/dominio/resumoMes";
import { db } from "@/lib/db";
import { buscarEscalaDoMes } from "@/lib/escala";
import { pode } from "@/lib/permissoes";
import { usuarioAtual } from "@/lib/sessao";
import { lerParametroMes, MESES, mesVizinho, parametroMes } from "./formatos";
import PainelEscala from "./PainelEscala";
import estilos from "./escala.module.css";

export const metadata = { title: "Escala · Agenda de plantão" };

// Abaixo disso, faltam pessoas para as 9 vagas de cada dia (RN7, D2).
const MINIMO_FUNCIONARIOS = 11;

export default function PaginaEscala({ searchParams }) {
  return (
    <Suspense fallback={<p className={estilos.carregandoPagina}>Carregando a escala…</p>}>
      <ConteudoEscala searchParams={searchParams} />
    </Suspense>
  );
}

async function ConteudoEscala({ searchParams }) {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/login");

  const parametros = await searchParams;
  await io(); // a data de hoje é da requisição (docs: functions/io.md)
  const hoje = hojeEmBrasilia(new Date());
  const { ano, mes } =
    lerParametroMes(parametros.mes) ?? { ano: Number(hoje.slice(0, 4)), mes: Number(hoje.slice(5, 7)) };

  // O administrador escolhe a unidade; os outros veem a própria.
  const unidades =
    usuario.perfil === "ADMIN"
      ? await db.unidade.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true } })
      : [];
  let unidadeId = usuario.unidadeId;
  if (usuario.perfil === "ADMIN") {
    const pedida = Number(parametros.unidade);
    unidadeId = unidades.some((u) => u.id === pedida) ? pedida : unidades[0]?.id;
  }

  if (unidadeId == null) {
    return (
      <>
        <Cabecalho usuario={usuario} atual="/escala" />
        <main className={estilos.pagina}>
          <p>Nenhuma unidade cadastrada ainda.</p>
        </main>
      </>
    );
  }

  const visao = await buscarEscalaDoMes(db, usuario, { unidadeId, ano, mes });
  if (visao.erro) {
    return (
      <>
        <Cabecalho usuario={usuario} atual="/escala" />
        <main className={estilos.pagina}>
          <p role="alert">{visao.erro}</p>
        </main>
      </>
    );
  }

  const dias = diasDoMes(ano, mes);
  const nomeMes = MESES[mes - 1];
  const anterior = mesVizinho(ano, mes, -1);
  const seguinte = mesVizinho(ano, mes, 1);
  const linkMes = ({ ano: a, mes: m }) => {
    const busca = new URLSearchParams({ mes: parametroMes(a, m) });
    if (usuario.perfil === "ADMIN") busca.set("unidade", String(unidadeId));
    return `/escala?${busca}`;
  };

  return (
    <>
      <Cabecalho usuario={usuario} unidadeNome={visao.unidade.nome} atual="/escala" />
      <main className={estilos.pagina}>
        <div className={estilos.topo}>
          <div>
            <h1 className={estilos.titulo}>
              Escala de {nomeMes} de {ano}
            </h1>
            <p className={estilos.subtitulo}>{visao.unidade.nome}</p>
          </div>

          <nav aria-label="Mês" className={estilos.navMes}>
            <Link href={linkMes(anterior)} className={estilos.botaoSecundario}>
              ← {MESES[anterior.mes - 1]}
            </Link>
            <Link href={linkMes(seguinte)} className={estilos.botaoSecundario}>
              {MESES[seguinte.mes - 1]} →
            </Link>
          </nav>
        </div>

        {usuario.perfil === "ADMIN" && (
          <form method="get" action="/escala" className={estilos.escolhaUnidade}>
            <input type="hidden" name="mes" value={parametroMes(ano, mes)} />
            <label htmlFor="unidade">Unidade</label>
            <select id="unidade" name="unidade" defaultValue={unidadeId}>
              {unidades.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nome}
                </option>
              ))}
            </select>
            <button type="submit" className={estilos.botaoSecundario}>
              Ver
            </button>
          </form>
        )}

        <PainelEscala
          ano={ano}
          mes={mes}
          nomeMes={nomeMes}
          dias={dias}
          hoje={hoje}
          unidadeId={unidadeId}
          usuario={{ id: usuario.id, perfil: usuario.perfil }}
          podeGerar={pode(usuario, "GERAR_ESCALA", { unidadeId })}
          escala={
            visao.escala && {
              geradaEm: visao.escala.geradaEm.toISOString(),
              plantoes: visao.escala.plantoes,
            }
          }
          resumo={visao.escala && resumirMes(visao.escala.plantoes, dias)}
          pessoas={visao.pessoas}
          folgasAprovadas={visao.folgasAprovadas}
          avisoInsuficientes={
            visao.funcionariosAtivos < MINIMO_FUNCIONARIOS
              ? `A unidade tem ${visao.funcionariosAtivos} funcionário${visao.funcionariosAtivos === 1 ? "" : "s"} ativo${visao.funcionariosAtivos === 1 ? "" : "s"}. Para cobrir as 9 vagas de cada dia são necessários pelo menos ${MINIMO_FUNCIONARIOS}; os turnos sem gente aparecem como incompletos.`
              : null
          }
        />
      </main>
    </>
  );
}
