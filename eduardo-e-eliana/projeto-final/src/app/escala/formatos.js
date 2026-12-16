// Nomes e formatos de data usados pelas telas da escala.

export const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

export const DIAS_SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

export const NOMES_TURNO = { MANHA: "Manhã", TARDE: "Tarde", NOITE: "Noite" };

export const MOTIVOS = {
  FUNCIONARIOS_DE_FOLGA: "funcionários de folga",
  FUNCIONARIOS_INSUFICIENTES: "funcionários insuficientes na unidade",
};

/** 0 = domingo ... 6 = sábado, de uma data AAAA-MM-DD. */
export function diaDaSemana(data) {
  const [ano, mes, dia] = data.split("-").map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay();
}

/** "2026-01" para { ano: 2026, mes: 1 }; null se inválido. */
export function lerParametroMes(texto) {
  const partes = /^(\d{4})-(\d{2})$/.exec(String(texto ?? ""));
  if (!partes) return null;
  const ano = Number(partes[1]);
  const mes = Number(partes[2]);
  return mes >= 1 && mes <= 12 ? { ano, mes } : null;
}

export function parametroMes(ano, mes) {
  return `${ano}-${String(mes).padStart(2, "0")}`;
}

export function mesVizinho(ano, mes, passo) {
  const indice = ano * 12 + (mes - 1) + passo;
  return { ano: Math.floor(indice / 12), mes: (indice % 12) + 1 };
}

/** "terça, 20 de janeiro" */
export function dataPorExtenso(data) {
  const [, mes, dia] = data.split("-").map(Number);
  return `${DIAS_SEMANA[diaDaSemana(data)]}, ${dia} de ${MESES[mes - 1]}`;
}
