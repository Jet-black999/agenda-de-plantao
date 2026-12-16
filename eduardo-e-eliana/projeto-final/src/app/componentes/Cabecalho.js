import Link from "next/link";
import { sair } from "@/app/login/acoes";
import estilos from "./Cabecalho.module.css";

const NOMES_PERFIL = {
  ADMIN: "Administrador",
  GESTOR: "Gestor de unidade",
  FUNCIONARIO: "Funcionário",
};

/**
 * Barra do topo das telas logadas. Recebe o usuário já lido da sessão pela
 * página, para não ler o cookie duas vezes.
 * @param {{ usuario: { nome: string, perfil: string }, unidadeNome?: string, atual: string }} props
 */
export default function Cabecalho({ usuario, unidadeNome, atual }) {
  const contexto = usuario.perfil === "ADMIN" ? "todas as unidades" : unidadeNome;
  const links = [
    { href: "/escala", rotulo: "Escala" },
    ...(usuario.perfil === "ADMIN" ? [{ href: "/unidades", rotulo: "Unidades" }] : []),
    ...(usuario.perfil === "ADMIN" ? [{ href: "/pessoas", rotulo: "Pessoas" }] : []),
    ...(usuario.perfil === "GESTOR" ? [{ href: "/pessoas", rotulo: "Funcionários" }] : []),
    ...(usuario.perfil === "GESTOR" ? [{ href: "/folgas", rotulo: "Folgas" }] : []),
    { href: "/meus-dados", rotulo: "Meus dados" },
  ];

  return (
    <header className={estilos.cabecalho}>
      <div className={estilos.marca}>Agenda de plantão</div>
      <nav aria-label="Principal" className={estilos.nav}>
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={atual === l.href ? "page" : undefined}
            className={estilos.link}
          >
            {l.rotulo}
          </Link>
        ))}
      </nav>
      <div className={estilos.usuario}>
        <div>
          <div className={estilos.nome}>{usuario.nome}</div>
          <div className={estilos.perfil}>
            {NOMES_PERFIL[usuario.perfil]}
            {contexto ? ` · ${contexto}` : ""}
          </div>
        </div>
        <form action={sair}>
          <button type="submit" className={estilos.sair}>
            Sair
          </button>
        </form>
      </div>
    </header>
  );
}
