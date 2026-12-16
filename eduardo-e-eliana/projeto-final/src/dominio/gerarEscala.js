// Geração da escala do mês (design.md, "Regra de negócio: o gerador de
// escala"). Função pura: a mesma entrada gera sempre a mesma escala.

import { diasDoMes } from "./datas.js";
import { diasSeguidosAntes, estaDisponivel } from "./disponibilidade.js";
import { corrigirRodizio } from "./rodizio.js";
import { motivoVagaLivre } from "./vagaLivre.js";

const TURNOS = ["MANHA", "TARDE", "NOITE"];
const VAGAS_POR_TURNO = 3;

// Decisão D6 (RN4 e RN6 da spec): o gerador roda duas tentativas.
// A: teto de 5 dias seguidos; no empate, MAIS dias seguidos (o 6º dia fica de
//    reserva para ajustes e as folgas se juntam em blocos).
// B: teto de 6; no empate, MENOS dias seguidos (cobre mais no limite).
export const TENTATIVAS = {
  A: { teto: 5, preferirMaisSeguidos: true },
  B: { teto: 6, preferirMaisSeguidos: false },
};

/**
 * Gera a escala do mês. Roda as duas tentativas e fica com a A se ela não
 * tiver mais vagas livres que a B; senão, com a B (RN4): cobrir os turnos vem
 * antes da reserva para ajustes.
 *
 * @param {object} entrada  ver gerarTentativa
 * @returns {{ plantoes: object[] }}
 */
export function gerarEscala(entrada) {
  const a = gerarTentativa(entrada, TENTATIVAS.A);
  const b = gerarTentativa(entrada, TENTATIVAS.B);
  return contarLivres(a.plantoes) <= contarLivres(b.plantoes) ? a : b;
}

/**
 * Uma tentativa: para cada dia e cada turno, escala os 3 primeiros
 * disponíveis na ordem da RN6. Vaga sem ninguém fica LIVRE, com o motivo da
 * RN7 (tarefa 6). No fim, corrige quem ficou fora do rodízio da folga semanal
 * (RN5), trocando um dia com um colega.
 *
 * @param {object} entrada
 * @param {number} entrada.ano
 * @param {number} entrada.mes  1 a 12
 * @param {{ id: number, ativo: boolean }[]} entrada.funcionarios
 * @param {{ funcionarioId: number, data: string }[]} [entrada.folgasAprovadas]
 * @param {{ teto: number, preferirMaisSeguidos: boolean }} tentativa
 * @returns {{ plantoes: { data: string, turno: string, funcionarioId: number|null,
 *   status: "OCUPADO"|"LIVRE", motivo: string|null }[] }}
 */
export function gerarTentativa(
  { ano, mes, funcionarios, folgasAprovadas = [] },
  { teto, preferirMaisSeguidos },
) {
  // Datas com plantão de cada funcionário, preenchidas ao longo da geração.
  const diasComPlantao = new Map(funcionarios.map((f) => [f.id, []]));
  const plantoes = [];
  // RN7: o motivo da vaga livre depende só de quantos funcionários ativos a
  // unidade tem, então é o mesmo para o mês inteiro.
  const motivo = motivoVagaLivre(funcionarios.filter((f) => f.ativo === true).length);

  for (const data of diasDoMes(ano, mes)) {
    for (const turno of TURNOS) {
      const escolhidos = funcionarios
        .filter((funcionario) =>
          estaDisponivel({
            funcionario,
            data,
            folgasAprovadas,
            diasComPlantao: diasComPlantao.get(funcionario.id),
            limite: teto,
          }),
        )
        .sort((a, b) => compararRN6(a, b, data, diasComPlantao, preferirMaisSeguidos))
        .slice(0, VAGAS_POR_TURNO);

      for (const funcionario of escolhidos) {
        diasComPlantao.get(funcionario.id).push(data);
        plantoes.push({
          data,
          turno,
          funcionarioId: funcionario.id,
          status: "OCUPADO",
          motivo: null,
        });
      }
      for (let vaga = escolhidos.length; vaga < VAGAS_POR_TURNO; vaga++) {
        plantoes.push({ data, turno, funcionarioId: null, status: "LIVRE", motivo });
      }
    }
  }

  return {
    plantoes: corrigirRodizio({ ano, mes, funcionarios, folgasAprovadas }, plantoes, teto),
  };
}

// RN6: menos plantões no mês; no empate, dias seguidos antes da data (mais,
// na tentativa A; menos, na B); se ainda empatar, a ordem do cadastro (id).
function compararRN6(a, b, data, diasComPlantao, preferirMaisSeguidos) {
  const diasA = diasComPlantao.get(a.id);
  const diasB = diasComPlantao.get(b.id);
  const seguidos = diasSeguidosAntes(diasA, data) - diasSeguidosAntes(diasB, data);
  return (
    diasA.length - diasB.length ||
    (preferirMaisSeguidos ? -seguidos : seguidos) ||
    a.id - b.id
  );
}

function contarLivres(plantoes) {
  return plantoes.filter((p) => p.status === "LIVRE").length;
}
