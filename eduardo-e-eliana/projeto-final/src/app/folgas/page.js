import { Suspense } from "react";
import { redirect } from "next/navigation";
import Cabecalho from "@/app/componentes/Cabecalho";
import estilos from "@/app/componentes/cadastro.module.css";
import { db } from "@/lib/db";
import { listarFolgasDaUnidade } from "@/lib/folgas";
import { usuarioAtual } from "@/lib/sessao";
import FormularioFolga from "./FormularioFolga";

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

async function ConteudoFolgas() {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/login");
  // Tarefa 16: só o gestor cadastra folgas da unidade. O pedido do
  // funcionário chega na tarefa 18.
  const resultado = await listarFolgasDaUnidade(db, usuario);
  if (resultado.erro) redirect("/escala");

  const [unidade, funcionarios] = await Promise.all([
    db.unidade.findUnique({ where: { id: usuario.unidadeId }, select: { nome: true } }),
    db.usuario.findMany({
      where: { perfil: "FUNCIONARIO", unidadeId: usuario.unidadeId, ativo: true },
      select: { id: true, nome: true },
    }),
  ]);
  funcionarios.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  return (
    <>
      <Cabecalho usuario={usuario} unidadeNome={unidade?.nome} atual="/folgas" />
      <main className={estilos.pagina}>
        <h1 className={estilos.titulo}>Folgas</h1>
        <p className={estilos.subtitulo}>
          A folga cadastrada aqui já vale como aprovada. Se o mês já tem escala, só o dia da folga é
          refeito: entra outra pessoa no lugar, e os outros dias não mudam.
        </p>
        <FormularioFolga funcionarios={funcionarios} />

        <div className={estilos.rolagem}>
          <table className={estilos.tabela}>
            <thead>
              <tr>
                <th scope="col">Dia</th>
                <th scope="col">Funcionário</th>
                <th scope="col">Origem</th>
                <th scope="col">Situação</th>
              </tr>
            </thead>
            <tbody>
              {resultado.folgas.map((f) => (
                <tr key={f.id}>
                  <td>{dataCurta(f.data)}</td>
                  <th scope="row">{f.nome}</th>
                  <td>{ORIGENS[f.origem]}</td>
                  <td>
                    <span className={estilos.selo}>{STATUS[f.status]}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {resultado.folgas.length === 0 && <p className={estilos.vazio}>Nenhuma folga cadastrada ainda.</p>}
        </div>
      </main>
    </>
  );
}
