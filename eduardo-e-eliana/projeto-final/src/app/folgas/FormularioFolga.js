"use client";

import { useActionState } from "react";
import estilos from "@/app/componentes/cadastro.module.css";
import { cadastrarFolgaAcao } from "./acoes";

/** @param {{ funcionarios: { id: number, nome: string }[] }} props */
export default function FormularioFolga({ funcionarios }) {
  const [estado, acao, enviando] = useActionState(cadastrarFolgaAcao, undefined);

  return (
    <>
      <form action={acao} className={estilos.formularioEmLinha} key={estado?.ok ? estado.mensagem : "form"} noValidate>
        <div className={estilos.campo}>
          <label htmlFor="funcionarioId">Funcionário</label>
          <select id="funcionarioId" name="funcionarioId" defaultValue={estado?.funcionarioId ?? ""} required>
            <option value="">Escolha</option>
            {funcionarios.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome}
              </option>
            ))}
          </select>
        </div>
        <div className={estilos.campo}>
          <label htmlFor="data">Dia da folga</label>
          <input id="data" name="data" type="date" defaultValue={estado?.data ?? ""} required />
        </div>
        <button type="submit" className={estilos.botaoPrimario} disabled={enviando}>
          {enviando ? "Cadastrando…" : "Cadastrar folga"}
        </button>
      </form>
      {estado && (
        <p className={estado.ok ? estilos.avisoOk : estilos.avisoErro} role={estado.ok ? "status" : "alert"}>
          {estado.ok ? estado.mensagem : estado.erro}
        </p>
      )}
    </>
  );
}
