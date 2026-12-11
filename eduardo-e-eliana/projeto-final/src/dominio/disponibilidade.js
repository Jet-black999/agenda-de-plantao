import { somarDias } from "./datas.js";

// RN4: ninguém trabalha mais de 6 dias seguidos. A geração pode usar um teto
// menor (5, tentativa A da decisão D6); o ajuste usa sempre este.
export const TETO_DIAS_SEGUIDOS = 6;

// Conta os dias seguidos de trabalho a partir de `data`, andando `passo`
// (-1 para trás, +1 para frente), sem contar a própria data.
function contarSeguidos(diasTrabalhados, data, passo) {
  let quantidade = 0;
  let dia = somarDias(data, passo);
  while (diasTrabalhados.has(dia)) {
    quantidade++;
    dia = somarDias(dia, passo);
  }
  return quantidade;
}

/**
 * Diz se um funcionário pode pegar um turno num dia.
 *
 * Serve à geração e ao ajuste: os dias seguidos são contados antes e depois
 * da data. Na geração os dias seguintes ainda estão vazios, então só os
 * anteriores contam; no ajuste, os dois lados contam (4.4).
 *
 * @param {object} p
 * @param {{ id: number, ativo: boolean }} p.funcionario
 * @param {string} p.data                    dia do turno, AAAA-MM-DD
 * @param {{ funcionarioId: number, data: string }[]} p.folgasAprovadas
 * @param {Set<number>} p.escaladosNoDia     ids já escalados em algum turno do dia
 * @param {Set<string>} p.diasTrabalhados    datas em que o funcionário já tem plantão
 * @param {number} [p.teto]                  máximo de dias seguidos (padrão: 6)
 * @returns {boolean}
 */
export function estaDisponivel({
  funcionario,
  data,
  folgasAprovadas,
  escaladosNoDia,
  diasTrabalhados,
  teto = TETO_DIAS_SEGUIDOS,
}) {
  if (funcionario.ativo === false) return false;

  const temFolga = folgasAprovadas.some(
    (folga) => folga.funcionarioId === funcionario.id && folga.data === data,
  );
  if (temFolga) return false; // 1.2

  if (escaladosNoDia.has(funcionario.id)) return false; // 1.4

  // Pegando este dia, ficaria com antes + 1 + depois dias seguidos.
  const seguidos =
    contarSeguidos(diasTrabalhados, data, -1) +
    1 +
    contarSeguidos(diasTrabalhados, data, +1);
  return seguidos <= teto; // 1.3, 4.4
}
