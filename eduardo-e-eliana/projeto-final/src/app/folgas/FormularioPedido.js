"use client";

import { useActionState } from "react";
import estilos from "@/app/componentes/cadastro.module.css";
import { pedirFolgaAcao } from "./acoes";

/** Só a data: sem motivo (D-03) e sem escolher a pessoa (D-12). */
export default function FormularioPedido({ minimo }) {
  const [estado, acao, enviando] = useActionState(pedirFolgaAcao, undefined);

  return (
    <>
      <form action={acao} className={estilos.formularioEmLinha} key={estado?.ok ? estado.mensagem : "form"} noValidate>
        <div className={estilos.campo}>
          <label htmlFor="data">Dia da folga</label>
          <input id="data" name="data" type="date" min={minimo} defaultValue={estado?.data ?? ""} aria-describedby="data-dica" required />
          <span id="data-dica" className={estilos.dica}>
            Peça com pelo menos 7 dias de antecedência.
          </span>
        </div>
        <button type="submit" className={estilos.botaoPrimario} disabled={enviando}>
          {enviando ? "Enviando…" : "Pedir folga"}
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
