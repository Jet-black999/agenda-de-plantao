"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import estilos from "@/app/componentes/cadastro.module.css";
import { excluirUnidadeAcao, salvarUnidadeAcao } from "./acoes";

function FormularioUnidade({ unidade, aoTerminar }) {
  const [estado, acao, enviando] = useActionState(async (anterior, formData) => {
    const resultado = await salvarUnidadeAcao(anterior, formData);
    if (resultado.ok) aoTerminar?.(resultado.mensagem);
    return resultado;
  }, undefined);
  const idCampo = unidade ? `nome-unidade-${unidade.id}` : "nome-unidade-nova";
  const erro = estado?.erros?.nome ?? estado?.erro;

  return (
    <form action={acao} className={estilos.formularioEmLinha} noValidate>
      {unidade && <input type="hidden" name="id" value={unidade.id} />}
      <div className={estilos.campo}>
        <label htmlFor={idCampo}>{unidade ? "Novo nome" : "Nova unidade"}</label>
        <input
          id={idCampo}
          name="nome"
          key={estado?.ok ? "limpo" : "digitado"}
          defaultValue={estado?.ok ? "" : (estado?.nome ?? unidade?.nome ?? "")}
          aria-invalid={Boolean(erro)}
          aria-describedby={`${idCampo}-erro`}
          required
        />
      </div>
      <button type="submit" className={estilos.botaoPrimario} disabled={enviando}>
        {enviando ? "Salvando…" : unidade ? "Salvar nome" : "Criar unidade"}
      </button>
      {unidade && (
        <button type="button" className={estilos.botaoSecundario} onClick={() => aoTerminar?.()}>
          Cancelar
        </button>
      )}
      <p id={`${idCampo}-erro`} className={estilos.erroCampo} role="alert">
        {erro}
      </p>
    </form>
  );
}

export default function PainelUnidades({ unidades }) {
  const [aviso, setAviso] = useState(null);
  const [editando, setEditando] = useState(null);
  const [excluindo, setExcluindo] = useState(null);
  const [pendente, iniciar] = useTransition();
  const dialogo = useRef(null);

  const pedirExclusao = (unidade) => {
    setExcluindo(unidade);
    dialogo.current?.showModal();
  };
  const confirmarExclusao = () => {
    const unidade = excluindo;
    iniciar(async () => {
      const resultado = await excluirUnidadeAcao(unidade.id);
      dialogo.current?.close();
      setAviso(resultado.ok ? { ok: true, texto: resultado.mensagem } : { ok: false, texto: resultado.erro });
    });
  };

  return (
    <>
      <FormularioUnidade aoTerminar={(mensagem) => setAviso({ ok: true, texto: mensagem })} />

      {aviso && (
        <p className={aviso.ok ? estilos.avisoOk : estilos.avisoErro} role="status">
          {aviso.texto}
        </p>
      )}

      <div className={estilos.rolagem}>
        <table className={estilos.tabela}>
          <thead>
            <tr>
              <th scope="col">Unidade</th>
              <th scope="col">Gestor</th>
              <th scope="col">Funcionários ativos</th>
              <th scope="col">Escalas</th>
              <th scope="col"><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            {unidades.map((u) => (
              <tr key={u.id}>
                <th scope="row">
                  {editando === u.id ? (
                    <FormularioUnidade
                      unidade={u}
                      aoTerminar={(mensagem) => {
                        setEditando(null);
                        if (mensagem) setAviso({ ok: true, texto: mensagem });
                      }}
                    />
                  ) : (
                    u.nome
                  )}
                </th>
                <td className={u.gestores.length ? undefined : estilos.inativo}>
                  {u.gestores.length ? u.gestores.join(", ") : "Sem gestor"}
                </td>
                <td>{u.funcionariosAtivos}</td>
                <td>{u.escalas}</td>
                <td>
                  <div className={estilos.acoes}>
                    <button
                      type="button"
                      className={`${estilos.botaoSecundario} ${estilos.botaoPequeno}`}
                      onClick={() => setEditando(u.id)}
                    >
                      Renomear
                    </button>
                    <button
                      type="button"
                      className={`${estilos.botaoPerigo} ${estilos.botaoPequeno}`}
                      onClick={() => pedirExclusao(u)}
                    >
                      Excluir
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {unidades.length === 0 && <p className={estilos.vazio}>Nenhuma unidade cadastrada.</p>}
      </div>

      <dialog ref={dialogo} className={estilos.dialogo} aria-labelledby="titulo-excluir">
        <h2 id="titulo-excluir">Excluir {excluindo?.nome}?</h2>
        <p>A exclusão não pode ser desfeita.</p>
        <div className={estilos.botoesFormulario}>
          <button type="button" className={estilos.botaoSecundario} onClick={() => dialogo.current?.close()}>
            Cancelar
          </button>
          <button type="button" className={estilos.botaoPerigo} onClick={confirmarExclusao} disabled={pendente}>
            {pendente ? "Excluindo…" : "Excluir"}
          </button>
        </div>
      </dialog>
    </>
  );
}
