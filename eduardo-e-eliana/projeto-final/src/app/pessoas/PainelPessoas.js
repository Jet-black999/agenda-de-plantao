"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import estilos from "@/app/componentes/cadastro.module.css";
import { mascaraCpf, mascaraTelefone } from "@/dominio/mascaras";
import { alternarAtivoAcao } from "./acoes";

const NOMES_PERFIL = { ADMIN: "Administrador", GESTOR: "Gestor", FUNCIONARIO: "Funcionário" };
const semAcento = (texto) =>
  String(texto ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Lista de pessoas com busca. O ADMIN edita gestores; o GESTOR, os
 * funcionários da unidade. O servidor confere de novo (RN14).
 */
export default function PainelPessoas({ pessoas, perfil }) {
  const [busca, setBusca] = useState("");
  const [aviso, setAviso] = useState(null);
  const [pendente, iniciar] = useTransition();
  const admin = perfil === "ADMIN";
  const editavel = (p) => (admin ? p.perfil === "GESTOR" : p.perfil === "FUNCIONARIO");

  const termo = semAcento(busca.trim());
  const digitos = busca.replace(/\D/g, "");
  const visiveis = pessoas.filter(
    (p) =>
      !termo ||
      semAcento(p.nome).includes(termo) ||
      p.email.includes(termo) ||
      p.login.includes(termo) ||
      (digitos.length >= 3 && p.cpf.includes(digitos)),
  );

  const alternar = (pessoa) =>
    iniciar(async () => {
      const resultado = await alternarAtivoAcao(pessoa.id);
      setAviso(resultado.ok ? { ok: true, texto: resultado.mensagem } : { ok: false, texto: resultado.erro });
    });

  return (
    <>
      <label htmlFor="busca-pessoas" className="sr-only">
        Buscar por nome, e-mail, usuário ou CPF
      </label>
      <input
        id="busca-pessoas"
        type="search"
        className={estilos.busca}
        placeholder="Buscar por nome, e-mail, usuário ou CPF"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
      />

      {aviso && (
        <p className={aviso.ok ? estilos.avisoOk : estilos.avisoErro} role="status">
          {aviso.texto}
        </p>
      )}

      <div className={estilos.rolagem}>
        <table className={estilos.tabela}>
          <thead>
            <tr>
              <th scope="col">Nome</th>
              {admin && <th scope="col">Perfil</th>}
              {admin && <th scope="col">Unidade</th>}
              <th scope="col">CPF</th>
              <th scope="col">E-mail</th>
              <th scope="col">Telefone</th>
              <th scope="col">Usuário</th>
              <th scope="col">Situação</th>
              <th scope="col"><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            {visiveis.map((p) => (
              <tr key={p.id} className={p.ativo ? undefined : estilos.inativo}>
                <th scope="row">{p.nome}</th>
                {admin && <td>{NOMES_PERFIL[p.perfil]}</td>}
                {admin && <td>{p.unidade ?? "Todas"}</td>}
                <td>{mascaraCpf(p.cpf)}</td>
                <td>{p.email}</td>
                <td>{mascaraTelefone(p.telefone)}</td>
                <td>{p.login}</td>
                <td>
                  <span className={estilos.selo}>{p.ativo ? "Ativo" : "Desativado"}</span>
                </td>
                <td>
                  {editavel(p) && (
                    <div className={estilos.acoes}>
                      <Link
                        href={`/pessoas/${p.id}`}
                        className={`${estilos.botaoSecundario} ${estilos.botaoPequeno}`}
                        aria-label={`Editar ${p.nome}`}
                      >
                        Editar
                      </Link>
                      <button
                        type="button"
                        className={`${p.ativo ? estilos.botaoPerigo : estilos.botaoSecundario} ${estilos.botaoPequeno}`}
                        onClick={() => alternar(p)}
                        disabled={pendente}
                        aria-label={`${p.ativo ? "Desativar" : "Reativar"} ${p.nome}`}
                      >
                        {p.ativo ? "Desativar" : "Reativar"}
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {visiveis.length === 0 && (
          <p className={estilos.vazio}>{pessoas.length ? "Ninguém encontrado com essa busca." : "Ninguém cadastrado ainda."}</p>
        )}
      </div>
    </>
  );
}
