"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { gerarEscalaAcao } from "./acoes";
import { dataPorExtenso, DIAS_SEMANA, diaDaSemana, NOMES_TURNO } from "./formatos";
import estilos from "./escala.module.css";

const LETRA_TURNO = { MANHA: "M", TARDE: "T", NOITE: "N" };
const CLASSE_TURNO = { MANHA: estilos.manha, TARDE: estilos.tarde, NOITE: estilos.noite };

const semAcento = (texto) =>
  texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const formatoGeradaEm = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

export default function PainelEscala({
  ano,
  mes,
  nomeMes,
  dias,
  hoje,
  unidadeId,
  usuario,
  podeGerar,
  escala,
  resumo,
  pessoas,
  folgasAprovadas,
  avisoInsuficientes,
}) {
  const [gerando, iniciarGeracao] = useTransition();
  const [erro, setErro] = useState(null);
  const [busca, setBusca] = useState("");
  const confirmacao = useRef(null);
  const ehFuncionario = usuario.perfil === "FUNCIONARIO";

  function gerar(confirmar) {
    setErro(null);
    confirmacao.current?.close();
    iniciarGeracao(async () => {
      const resultado = await gerarEscalaAcao({ unidadeId, ano, mes, confirmar });
      if (resultado.precisaConfirmar) confirmacao.current?.showModal();
      else if (resultado.erro) setErro(resultado.erro);
    });
  }

  // Índices para montar a lista sem percorrer os plantões a cada célula.
  const { turnoDe, livresPorDia } = useMemo(() => {
    const turnos = new Map();
    const livres = new Map();
    for (const p of escala?.plantoes ?? []) {
      if (p.funcionarioId != null) turnos.set(`${p.funcionarioId}|${p.data}`, p.turno);
      if (p.status === "LIVRE") livres.set(p.data, (livres.get(p.data) ?? 0) + 1);
    }
    return { turnoDe: turnos, livresPorDia: livres };
  }, [escala]);
  const folgas = useMemo(
    () => new Set(folgasAprovadas.map((f) => `${f.funcionarioId}|${f.data}`)),
    [folgasAprovadas],
  );

  // Gestor e administrador buscam também pelo e-mail (5.3, 5.6); o
  // funcionário só pelo nome, porque não recebe o e-mail dos colegas (5.4).
  const termo = semAcento(busca.trim());
  const filtradas = pessoas.filter(
    (p) =>
      !termo ||
      semAcento(p.nome).includes(termo) ||
      (p.email != null && p.email.toLowerCase().includes(termo)),
  );

  const linkDia = (data) =>
    usuario.perfil === "ADMIN" ? `/escala/${data}?unidade=${unidadeId}` : `/escala/${data}`;

  return (
    <section aria-labelledby="titulo-lista" className={estilos.painel}>
      {avisoInsuficientes && (
        <p className={estilos.aviso} role="note">
          {avisoInsuficientes}
        </p>
      )}

      {podeGerar && (
        <div className={estilos.acoes}>
          <button
            type="button"
            className={estilos.botaoPrimario}
            onClick={() => gerar(false)}
            disabled={gerando}
          >
            {escala ? "Gerar de novo" : `Gerar a escala de ${nomeMes}`}
          </button>
          {erro && (
            <p className={estilos.erro} role="alert">
              {erro}
            </p>
          )}
        </div>
      )}

      <dialog
        ref={confirmacao}
        className={estilos.dialogo}
        aria-labelledby="titulo-confirmacao"
      >
        <h2 id="titulo-confirmacao">Substituir a escala?</h2>
        <p>
          {nomeMes[0].toUpperCase() + nomeMes.slice(1)} de {ano} já tem escala. A escala atual
          será apagada e substituída por uma nova. As escalas de outros meses não mudam.
        </p>
        <div className={estilos.botoesDialogo}>
          <button type="button" className={estilos.botaoSecundario} onClick={() => confirmacao.current?.close()}>
            Cancelar
          </button>
          <button type="button" className={estilos.botaoPrimario} onClick={() => gerar(true)}>
            Substituir escala
          </button>
        </div>
      </dialog>

      {gerando ? (
        <div className={estilos.gerando} role="status">
          <h2>Gerando a escala de {nomeMes}…</h2>
          <p>
            Testando as duas tentativas (limite de 5 e de 6 dias seguidos) com os funcionários
            ativos e as folgas aprovadas.
          </p>
        </div>
      ) : !escala ? (
        <div className={estilos.vazio}>
          <h2 id="titulo-lista">Ainda não há escala de {nomeMes}</h2>
          <p>
            {podeGerar
              ? `Gere a escala para distribuir os plantões do mês entre os funcionários ativos, respeitando as folgas aprovadas.`
              : "O gestor da sua unidade ainda não gerou a escala deste mês. Volte mais tarde."}
          </p>
        </div>
      ) : (
        <>
          <Resumo
            ehFuncionario={ehFuncionario}
            resumo={resumo}
            dias={dias}
            escala={escala}
            usuarioId={usuario.id}
            hoje={hoje}
          />

          <div className={estilos.busca}>
            <label htmlFor="busca">
              {ehFuncionario ? "Buscar pelo nome" : "Buscar por nome ou e-mail"}
            </label>
            <input
              id="busca"
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder={ehFuncionario ? "Nome" : "Nome ou e-mail"}
            />
          </div>

          <h2 id="titulo-lista" className={estilos.semEstilo}>
            Plantões de cada funcionário
          </h2>
          <div className={estilos.rolagem} tabIndex={0} aria-label="Lista de plantões (role para os lados)">
            <table className={estilos.tabela}>
              <caption className={estilos.semEstilo}>
                Plantões de cada funcionário em {nomeMes} de {ano}. M = manhã, T = tarde, N = noite,
                F = folga aprovada.
              </caption>
              <thead>
                <tr>
                  <th scope="col" className={estilos.colunaNome}>
                    Funcionário
                  </th>
                  {dias.map((data) => {
                    const livres = livresPorDia.get(data) ?? 0;
                    const semana = diaDaSemana(data);
                    return (
                      <th
                        key={data}
                        scope="col"
                        className={[
                          estilos.colunaDia,
                          semana === 0 || semana === 6 ? estilos.fimDeSemana : "",
                          data === hoje ? estilos.hoje : "",
                        ].join(" ")}
                      >
                        <Link
                          href={linkDia(data)}
                          aria-label={`${dataPorExtenso(data)}${data === hoje ? ", hoje" : ""}, ${
                            livres
                              ? `${livres} ${livres === 1 ? "vaga livre" : "vagas livres"}`
                              : "todos os turnos completos"
                          }`}
                        >
                          <span className={estilos.letraSemana}>
                            {DIAS_SEMANA[semana][0].toUpperCase()}
                          </span>
                          {Number(data.slice(8))}
                        </Link>
                      </th>
                    );
                  })}
                  <th scope="col" className={estilos.colunaTotal}>
                    Plantões
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtradas.map((pessoa) => {
                  let total = 0;
                  const voce = pessoa.id === usuario.id;
                  return (
                    <tr key={pessoa.id} className={voce ? estilos.voce : undefined}>
                      <th scope="row" className={estilos.colunaNome}>
                        {pessoa.nome}
                        {voce && <span className={estilos.etiqueta}>você</span>}
                        {!pessoa.ativo && <span className={estilos.etiqueta}>desativado</span>}
                      </th>
                      {dias.map((data) => {
                        const turno = turnoDe.get(`${pessoa.id}|${data}`);
                        const folga = folgas.has(`${pessoa.id}|${data}`);
                        if (turno) total++;
                        const semana = diaDaSemana(data);
                        return (
                          <td
                            key={data}
                            className={semana === 0 || semana === 6 ? estilos.fimDeSemana : undefined}
                          >
                            {turno ? (
                              <span
                                className={`${estilos.turno} ${CLASSE_TURNO[turno]}`}
                                title={NOMES_TURNO[turno]}
                              >
                                {LETRA_TURNO[turno]}
                                <span className={estilos.semEstilo}> ({NOMES_TURNO[turno]})</span>
                              </span>
                            ) : folga ? (
                              <span className={`${estilos.turno} ${estilos.folga}`} title="Folga aprovada">
                                F<span className={estilos.semEstilo}> (folga aprovada)</span>
                              </span>
                            ) : null}
                          </td>
                        );
                      })}
                      <td className={estilos.colunaTotal}>{total}</td>
                    </tr>
                  );
                })}
                {filtradas.length === 0 && (
                  <tr>
                    <td colSpan={dias.length + 2} className={estilos.semResultado}>
                      Ninguém encontrado para “{busca}”.
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" className={`${estilos.colunaNome} ${estilos.linhaLivres}`}>
                    Vagas livres
                  </th>
                  {dias.map((data) => {
                    const livres = livresPorDia.get(data) ?? 0;
                    return (
                      <td key={data} className={livres ? estilos.celulaLivre : undefined}>
                        {livres || ""}
                      </td>
                    );
                  })}
                  <td className={estilos.colunaTotal}>{resumo.vagasLivres}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className={estilos.legenda}>
            Gerada em {formatoGeradaEm.format(new Date(escala.geradaEm))}. Clique num dia para ver
            os turnos.
          </p>
        </>
      )}
    </section>
  );
}

function Resumo({ ehFuncionario, resumo, dias, escala, usuarioId, hoje }) {
  let itens;
  if (ehFuncionario) {
    const meus = escala.plantoes
      .filter((p) => p.funcionarioId === usuarioId)
      .sort((a, b) => a.data.localeCompare(b.data));
    const proximo = meus.find((p) => p.data >= hoje);
    itens = [
      ["Seus plantões no mês", String(meus.length)],
      ["Seus dias sem plantão", String(dias.length - meus.length)],
      [
        "Próximo plantão",
        proximo ? `${dataPorExtenso(proximo.data)} · ${NOMES_TURNO[proximo.turno]}` : "Nenhum neste mês",
      ],
    ];
  } else {
    itens = [
      ["Dias completos", `${resumo.diasCompletos} de ${dias.length}`],
      ["Turnos incompletos", String(resumo.turnosIncompletos)],
      ["Vagas livres", String(resumo.vagasLivres)],
    ];
  }
  return (
    <dl className={estilos.resumo}>
      {itens.map(([rotulo, valor]) => (
        <div key={rotulo} className={estilos.cartaoResumo}>
          <dt>{rotulo}</dt>
          <dd>{valor}</dd>
        </div>
      ))}
    </dl>
  );
}
