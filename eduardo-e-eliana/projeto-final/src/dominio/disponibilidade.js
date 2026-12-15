// Disponibilidade de um funcionário para uma vaga (design.md, passo 1.1 do
// gerador, e ajuste de um dia). Datas são texto AAAA-MM-DD.

import { somarDias } from "./datas.js";

// RN4: ninguém trabalha mais de 6 dias seguidos. A geração pode usar um teto
// menor (5, tentativa A da decisão D6); o ajuste usa sempre este.
export const TETO_DIAS_SEGUIDOS = 6;

function contarSeguidos(diasComPlantao, data, passo) {
  const dias = new Set(diasComPlantao);
  let quantidade = 0;
  let dia = somarDias(data, passo);
  while (dias.has(dia)) {
    quantidade++;
    dia = somarDias(dia, passo);
  }
  return quantidade;
}

/** Dias seguidos com plantão que terminam na véspera de `data`. */
export function diasSeguidosAntes(diasComPlantao, data) {
  return contarSeguidos(diasComPlantao, data, -1);
}

/** Dias seguidos com plantão que começam no dia seguinte a `data`. */
export function diasSeguidosDepois(diasComPlantao, data) {
  return contarSeguidos(diasComPlantao, data, 1);
}

/**
 * Diz se o funcionário pode pegar uma vaga em `data`.
 *
 * Na geração, os dias seguintes ainda não foram escalados e `limite` é o teto
 * da tentativa (5 ou 6, decisão D6). No ajuste, os dias seguintes já estão na
 * escala e contam também; o limite é 6 (RN4 da spec).
 *
 * @param {object} situacao
 * @param {{ id: number, ativo: boolean }} situacao.funcionario
 * @param {string} situacao.data  AAAA-MM-DD
 * @param {{ funcionarioId: number, data: string }[]} situacao.folgasAprovadas
 * @param {Iterable<string>} situacao.diasComPlantao  datas em que o funcionário já tem plantão na escala
 * @param {number} [situacao.limite]  máximo de dias seguidos com plantão (padrão: 6)
 * @returns {boolean}
 */
export function estaDisponivel({
  funcionario,
  data,
  folgasAprovadas,
  diasComPlantao,
  limite = TETO_DIAS_SEGUIDOS,
}) {
  if (!funcionario.ativo) return false;

  const deFolga = folgasAprovadas.some(
    (folga) => folga.funcionarioId === funcionario.id && folga.data === data,
  );
  if (deFolga) return false;

  const dias = new Set(diasComPlantao);
  if (dias.has(data)) return false;

  const seguidos =
    diasSeguidosAntes(dias, data) + 1 + diasSeguidosDepois(dias, data);
  return seguidos <= limite;
}
