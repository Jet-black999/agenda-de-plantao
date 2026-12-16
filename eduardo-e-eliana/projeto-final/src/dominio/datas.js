// Datas são texto AAAA-MM-DD, sem hora, para evitar erros de fuso (design.md).

function doisDigitos(numero) {
  return String(numero).padStart(2, "0");
}

/**
 * Devolve as datas de um mês, em ordem, no formato AAAA-MM-DD.
 * @param {number} ano  ex.: 2026
 * @param {number} mes  1 (janeiro) a 12 (dezembro)
 * @returns {string[]}
 */
export function diasDoMes(ano, mes) {
  // Dia 0 do mês seguinte é o último dia deste mês. UTC para não depender do fuso.
  const quantidade = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  const prefixo = `${ano}-${doisDigitos(mes)}-`;

  return Array.from(
    { length: quantidade },
    (_, indice) => prefixo + doisDigitos(indice + 1),
  );
}

/**
 * Soma (ou subtrai, se negativo) dias a uma data AAAA-MM-DD.
 * @param {string} data  ex.: "2026-01-31"
 * @param {number} dias  ex.: 1 ou -1
 * @returns {string}     ex.: "2026-02-01"
 */
export function somarDias(data, dias) {
  const [ano, mes, dia] = data.split("-").map(Number);
  const resultado = new Date(Date.UTC(ano, mes - 1, dia + dias));
  return (
    `${resultado.getUTCFullYear()}-` +
    `${doisDigitos(resultado.getUTCMonth() + 1)}-` +
    doisDigitos(resultado.getUTCDate())
  );
}

const FORMATO_BRASILIA = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * A data de hoje no fuso de Brasília, sem hora (spec, Definições: "Hoje").
 * @param {Date} agora
 * @returns {string} AAAA-MM-DD
 */
export function hojeEmBrasilia(agora) {
  // O formato en-CA já sai como AAAA-MM-DD.
  return FORMATO_BRASILIA.format(agora);
}

// Antecedência mínima do pedido de folga, em dias de calendário (RN9).
export const ANTECEDENCIA_MINIMA_DIAS = 7;

function diasDesde1970(data) {
  const [ano, mes, dia] = data.split("-").map(Number);
  return Date.UTC(ano, mes - 1, dia) / 86_400_000;
}

/**
 * Diz se a folga pode ser pedida hoje: precisa de pelo menos 7 dias de
 * calendário de antecedência (RN9, critério 4.6). Não há prazo máximo (D-18).
 * @param {string} dataFolga  AAAA-MM-DD
 * @param {string} hoje       AAAA-MM-DD, no fuso de Brasília (hojeEmBrasilia)
 * @returns {boolean}
 */
export function podePedirFolga(dataFolga, hoje) {
  return diasDesde1970(dataFolga) - diasDesde1970(hoje) >= ANTECEDENCIA_MINIMA_DIAS;
}
