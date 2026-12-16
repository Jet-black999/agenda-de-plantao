// Conferência das regras da escala (plano, tarefa 3). Devolve a lista de
// violações; vazia quando a escala respeita as regras. Cada mensagem começa
// pela regra da spec.
//
// Serve aos testes da geração e do ajuste (tests/dominio/regras.js reexporta
// daqui) e ao servidor: uma escala com violações não é salva (spec, caso de
// borda "A escala gerada não passa na conferência das regras").

import { diasDoMes, somarDias } from "./datas.js";
import { MOTIVOS_VAGA_LIVRE } from "./vagaLivre.js";

const TURNOS = ["MANHA", "TARDE", "NOITE"];
const VAGAS_POR_TURNO = 3;

/**
 * @param {{ data: string, turno: string, funcionarioId: number|null, status: string }[]} plantoes
 * @param {object} contexto
 * @param {number} contexto.ano
 * @param {number} contexto.mes
 * @param {{ funcionarioId: number, data: string }[]} [contexto.folgasAprovadas]
 * @param {number} [contexto.limiteSeguidos]  padrão: 6 (RN4)
 * @returns {string[]}
 */
export function violacoes(
  plantoes,
  { ano, mes, folgasAprovadas = [], limiteSeguidos = 6 },
) {
  const erros = [];

  for (const p of plantoes) {
    if (p.status === "OCUPADO" && p.funcionarioId == null) {
      erros.push(`Vaga OCUPADO sem funcionário em ${p.data} ${p.turno}`);
    }
    if (p.status === "LIVRE" && p.funcionarioId != null) {
      erros.push(`Vaga LIVRE com funcionário em ${p.data} ${p.turno}`);
    }
    // RN7: toda vaga LIVRE tem um dos motivos, e vaga OCUPADO não tem motivo.
    if (p.status === "LIVRE" && !MOTIVOS_VAGA_LIVRE.includes(p.motivo)) {
      erros.push(`RN7: vaga LIVRE sem motivo em ${p.data} ${p.turno}`);
    }
    if (p.status === "OCUPADO" && p.motivo != null) {
      erros.push(`RN7: vaga OCUPADO com motivo em ${p.data} ${p.turno}`);
    }
  }

  // RN1: cada dia do mês tem 3 vagas em cada turno.
  for (const data of diasDoMes(ano, mes)) {
    for (const turno of TURNOS) {
      const vagas = plantoes.filter((p) => p.data === data && p.turno === turno);
      if (vagas.length !== VAGAS_POR_TURNO) {
        erros.push(`RN1: ${data} ${turno} tem ${vagas.length} vagas, e não ${VAGAS_POR_TURNO}`);
      }
    }
  }

  // Datas com plantão de cada funcionário.
  const diasPorFuncionario = new Map();
  for (const p of plantoes) {
    if (p.status !== "OCUPADO" || p.funcionarioId == null) continue;
    const dias = diasPorFuncionario.get(p.funcionarioId) ?? [];
    dias.push(p.data);
    diasPorFuncionario.set(p.funcionarioId, dias);
  }

  for (const [funcionarioId, dias] of diasPorFuncionario) {
    // RN2: no máximo uma vaga por dia.
    const vistos = new Set();
    for (const data of dias) {
      if (vistos.has(data)) {
        erros.push(`RN2: funcionário ${funcionarioId} em mais de uma vaga em ${data}`);
      }
      vistos.add(data);
    }

    // RN3: nenhuma vaga em dia de folga aprovada.
    for (const folga of folgasAprovadas) {
      if (folga.funcionarioId === funcionarioId && vistos.has(folga.data)) {
        erros.push(`RN3: funcionário ${funcionarioId} escalado na folga aprovada de ${folga.data}`);
      }
    }

    // RN4: maior sequência de dias seguidos com plantão.
    let maior = 0;
    for (const data of vistos) {
      if (vistos.has(somarDias(data, -1))) continue; // não é o início de uma sequência
      let tamanho = 1;
      while (vistos.has(somarDias(data, tamanho))) tamanho++;
      maior = Math.max(maior, tamanho);
    }
    if (maior > limiteSeguidos) {
      erros.push(
        `RN4: funcionário ${funcionarioId} tem ${maior} dias seguidos, acima de ${limiteSeguidos}`,
      );
    }
  }

  return erros;
}

/** Quantidade de vagas LIVRE da escala. */
export function contarLivres(plantoes) {
  return plantoes.filter((p) => p.status === "LIVRE").length;
}
