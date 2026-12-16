import { Suspense } from "react";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/sessao";
import { sair } from "./login/acoes";
import estilos from "./page.module.css";

// Página inicial provisória: mostra quem está logado. A tela da escala
// (tarefa 13) vai ocupar este lugar.

const NOMES_PERFIL = {
  ADMIN: "Administrador",
  GESTOR: "Gestor",
  FUNCIONARIO: "Funcionário",
};

export default function Inicio() {
  return (
    <main className={estilos.pagina}>
      {/* Ler o cookie da sessão é dado da requisição: com cacheComponents,
          precisa ficar dentro de um Suspense. */}
      <Suspense fallback={<p className={estilos.carregando}>Carregando…</p>}>
        <Saudacao />
      </Suspense>
    </main>
  );
}

async function Saudacao() {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/login");

  return (
    <div className={estilos.cartao}>
      <h1>Olá, {usuario.nome}</h1>
      <p className={estilos.perfil}>{NOMES_PERFIL[usuario.perfil]}</p>
      <form action={sair}>
        <button type="submit" className={estilos.sair}>
          Sair
        </button>
      </form>
    </div>
  );
}
