// Motivo da vaga LIVRE (RN7 da spec, decisão D2 do plano). Usado pela geração
// (tarefa 6) e pelo ajuste de um dia (tarefa 7).

// Com menos que isso, faltam pessoas para as 9 vagas de cada dia (D2).
export const MINIMO_FUNCIONARIOS = 11;

export const MOTIVOS_VAGA_LIVRE = ["FUNCIONARIOS_DE_FOLGA", "FUNCIONARIOS_INSUFICIENTES"];

/**
 * @param {number} quantidadeAtivos  funcionários ativos da unidade
 * @returns {"FUNCIONARIOS_INSUFICIENTES" | "FUNCIONARIOS_DE_FOLGA"}
 */
export function motivoVagaLivre(quantidadeAtivos) {
  return quantidadeAtivos < MINIMO_FUNCIONARIOS
    ? "FUNCIONARIOS_INSUFICIENTES"
    : "FUNCIONARIOS_DE_FOLGA";
}
