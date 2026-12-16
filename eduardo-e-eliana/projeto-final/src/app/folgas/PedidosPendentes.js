"use client";

import { useState, useTransition } from "react";
import estilos from "@/app/componentes/cadastro.module.css";
import { decidirPedidoAcao } from "./acoes";

const dataCurta = (data) => data.split("-").reverse().join("/");

/** Pedidos pendentes da unidade, com Aprovar e Recusar. Só nome, data e status (D-16). */
export default function PedidosPendentes({ pedidos }) {
  const [aviso, setAviso] = useState(null);
  const [emAndamento, setEmAndamento] = useState(null);
  const [pendente, iniciar] = useTransition();

  const decidir = (pedido, decisao) => {
    setEmAndamento(pedido.id);
    iniciar(async () => {
      const resultado = await decidirPedidoAcao({ folgaId: pedido.id, decisao });
      setAviso(resultado.ok ? { ok: true, texto: resultado.mensagem } : { ok: false, texto: resultado.erro });
      setEmAndamento(null);
    });
  };

  return (
    <>
      {aviso && (
        <p className={aviso.ok ? estilos.avisoOk : estilos.avisoErro} role={aviso.ok ? "status" : "alert"}>
          {aviso.texto}
        </p>
      )}
      <div className={estilos.rolagem}>
        <table className={estilos.tabela}>
          <thead>
            <tr>
              <th scope="col">Dia</th>
              <th scope="col">Funcionário</th>
              <th scope="col">Situação</th>
              <th scope="col"><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            {pedidos.map((p) => (
              <tr key={p.id}>
                <td>{dataCurta(p.data)}</td>
                <th scope="row">{p.nome}</th>
                <td>
                  <span className={estilos.selo}>Pendente</span>
                </td>
                <td>
                  <div className={estilos.acoes}>
                    <button
                      type="button"
                      className={`${estilos.botaoPrimario} ${estilos.botaoPequeno}`}
                      onClick={() => decidir(p, "APROVAR")}
                      disabled={pendente}
                      aria-label={`Aprovar a folga de ${p.nome} em ${dataCurta(p.data)}`}
                    >
                      {emAndamento === p.id ? "Salvando…" : "Aprovar"}
                    </button>
                    <button
                      type="button"
                      className={`${estilos.botaoSecundario} ${estilos.botaoPequeno}`}
                      onClick={() => decidir(p, "RECUSAR")}
                      disabled={pendente}
                      aria-label={`Recusar a folga de ${p.nome} em ${dataCurta(p.data)}`}
                    >
                      Recusar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {pedidos.length === 0 && <p className={estilos.vazio}>Nenhum pedido esperando decisão.</p>}
      </div>
    </>
  );
}
