"use client";

import { useActionState } from "react";
import { entrar } from "./acoes";
import estilos from "./login.module.css";

export default function FormularioLogin() {
  const [estado, acao, enviando] = useActionState(entrar, undefined);
  const invalido = Boolean(estado?.erro);

  return (
    <form action={acao} className={estilos.formulario} noValidate>
      <div className={estilos.campo}>
        <label htmlFor="usuario">Usuário</label>
        <input
          id="usuario"
          name="usuario"
          autoComplete="username"
          autoCapitalize="none"
          defaultValue={estado?.usuario ?? ""}
          aria-invalid={invalido}
          aria-describedby="erro-login"
          required
        />
      </div>

      <div className={estilos.campo}>
        <label htmlFor="senha">Senha</label>
        <input
          id="senha"
          name="senha"
          type="password"
          autoComplete="current-password"
          aria-invalid={invalido}
          aria-describedby="erro-login"
          required
        />
      </div>

      <p id="erro-login" className={estilos.erro} role="alert">
        {estado?.erro}
      </p>

      <button type="submit" className={estilos.botao} disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
