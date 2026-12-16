import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import Cabecalho from "@/app/componentes/Cabecalho";
import estilos from "@/app/componentes/cadastro.module.css";
import { ANTECEDENCIA_MINIMA_DIAS, hojeEmBrasilia, somarDias } from "@/dominio/datas";
import { db } from "@/lib/db";
import { listarPedidos } from "@/lib/folgas";
import { usuarioAtual } from "@/lib/sessao";
import FormularioFolga from "./FormularioFolga";
import FormularioPedido from "./FormularioPedido";
import PedidosPendentes from "./PedidosPendentes";

export const metadata = { title: "Folgas · Agenda de plantão" };

const ORIGENS = { PEDIDA: "Pedida pelo funcionário", CADASTRADA_GESTOR: "Cadastrada pelo gestor" };
const STATUS = { PENDENTE: "Pendente", APROVADA: "Aprovada", RECUSADA: "Recusada" };
const dataCurta = (data) => data.split("-").reverse().join("/");

export default function PaginaFolgas() {
  return (
    <Suspense fallback={<p className={estilos.carregando}>Carregando…</p>}>
      <ConteudoFolgas />
    </Suspense>
  );
}

function TabelaFolgas({ folgas, comNome, vazio }) {
  return (
    <div className={estilos.rolagem}>
      <table className={estilos.tabela}>
        <thead>
          <tr>
            <th scope="col">Dia</th>
            {comNome && <th scope="col">Funcionário</th>}
            <th scope="col">Origem</th>
            <th scope="col">Situação</th>
          </tr>
        </thead>
        <tbody>
          {folgas.map((f) => (
            <tr key={f.id}>
              <td>{dataCurta(f.data)}</td>
              {comNome && <th scope="row">{f.nome}</th>}
              <td>{ORIGENS[f.origem]}</td>
              <td>
                <span className={estilos.selo}>{STATUS[f.status]}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {folgas.length === 0 && <p className={estilos.vazio}>{vazio}</p>}
    </div>
  );
}

async function ConteudoFolgas() {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/login");
  // FUNCIONARIO pede; GESTOR cadastra e decide; ADMIN não tem ação de pedido (D-15).
  const resultado = await listarPedidos(db, usuario);
  if (resultado.erro) redirect("/escala");
  const unidade = await db.unidade.findUnique({ where: { id: usuario.unidadeId }, select: { nome: true } });

  if (usuario.perfil === "FUNCIONARIO") {
    await io();
    const minimo = somarDias(hojeEmBrasilia(new Date()), ANTECEDENCIA_MINIMA_DIAS);
    return (
      <>
        <Cabecalho usuario={usuario} unidadeNome={unidade?.nome} atual="/folgas" />
        <main className={estilos.pagina}>
          <h1 className={estilos.titulo}>Folgas</h1>
          <p className={estilos.subtitulo}>
            O pedido vai para o gestor da sua unidade. A folga só vale depois de aprovada.
          </p>
          <FormularioPedido minimo={minimo} />
          <h2 className={estilos.secao}>Meus pedidos</h2>
          <TabelaFolgas folgas={resultado.pedidos} vazio="Você ainda não pediu folga." />
        </main>
      </>
    );
  }

  const funcionarios = await db.usuario.findMany({
    where: { perfil: "FUNCIONARIO", unidadeId: usuario.unidadeId, ativo: true },
    select: { id: true, nome: true },
  });
  funcionarios.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const pendentes = resultado.pedidos.filter((p) => p.status === "PENDENTE");
  const decididas = resultado.pedidos.filter((p) => p.status !== "PENDENTE");

  return (
    <>
      <Cabecalho usuario={usuario} unidadeNome={unidade?.nome} atual="/folgas" />
      <main className={estilos.pagina}>
        <h1 className={estilos.titulo}>Folgas</h1>
        <p className={estilos.subtitulo}>
          Ao aprovar um pedido, ou cadastrar uma folga, num mês que já tem escala, só o dia da folga é
          refeito: entra outra pessoa no lugar, e os outros dias não mudam.
        </p>

        <h2 className={estilos.secao}>Pedidos pendentes</h2>
        <PedidosPendentes pedidos={pendentes} />

        <h2 className={estilos.secao}>Cadastrar folga</h2>
        <p className={estilos.subtitulo}>A folga cadastrada aqui já vale como aprovada.</p>
        <FormularioFolga funcionarios={funcionarios} />

        <h2 className={estilos.secao}>Folgas da unidade</h2>
        <TabelaFolgas folgas={decididas} comNome vazio="Nenhuma folga decidida ainda." />
      </main>
    </>
  );
}
