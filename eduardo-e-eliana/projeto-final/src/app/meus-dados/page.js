import { Suspense } from "react";
import { redirect } from "next/navigation";
import Cabecalho from "@/app/componentes/Cabecalho";
import { mascaraCpf, mascaraTelefone } from "@/dominio/mascaras";
import { db } from "@/lib/db";
import { usuarioAtual } from "@/lib/sessao";
import { buscarMeusDados } from "@/lib/usuarios";
import estilos from "./meusDados.module.css";

export const metadata = { title: "Meus dados · Agenda de plantão" };

// Nota de cada perfil, como no protótipo (tela "Meus dados").
const NOTAS = {
  ADMIN: "Seus dados são mantidos pela administração do sistema.",
  GESTOR: "Para corrigir algum dado, fale com o administrador.",
  FUNCIONARIO:
    "Para corrigir algum dado, fale com o gestor da sua unidade. Seus colegas veem só o seu nome na escala.",
};

export default function PaginaMeusDados() {
  return (
    <Suspense fallback={<p className={estilos.carregando}>Carregando…</p>}>
      <ConteudoMeusDados />
    </Suspense>
  );
}

async function ConteudoMeusDados() {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/login");
  const dados = await buscarMeusDados(db, usuario);
  if (!dados) redirect("/login");

  const campos = [
    ["Nome", dados.nome],
    ["CPF", mascaraCpf(dados.cpf)],
    ["E-mail", dados.email],
    ["Telefone", mascaraTelefone(dados.telefone)],
    ["Usuário de acesso", dados.login],
    ["Unidade", dados.unidade ?? "Todas (administração)"],
  ];

  return (
    <>
      <Cabecalho usuario={usuario} unidadeNome={dados.unidade} atual="/meus-dados" />
      <main className={estilos.pagina}>
        <h1 className={estilos.titulo}>Meus dados</h1>
        <dl className={estilos.campos}>
          {campos.map(([rotulo, valor]) => (
            <div key={rotulo} className={estilos.campo}>
              <dt>{rotulo}</dt>
              <dd>{valor}</dd>
            </div>
          ))}
        </dl>
        <p className={estilos.nota}>{NOTAS[dados.perfil]}</p>
      </main>
    </>
  );
}
