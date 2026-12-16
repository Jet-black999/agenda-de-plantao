// Rodízio da folga semanal (RN5 da spec). Usado pelo gerador, que corrige quem
// ficou fora do rodízio, e pelo ajuste de um dia, que não deixa o substituto
// sair dele.

import { diasDoMes } from "./datas.js";

export function diaDaSemana(data) {
  const [ano, mes, dia] = data.split("-").map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay();
}

/**
 * RN5: as folgas semanais (dias do mês sem plantão que não são folga
 * aprovada) caem em pelo menos 2 dias da semana diferentes. Quem tem menos de
 * 2 folgas semanais no mês não tem rodízio a cumprir.
 *
 * @param {string[]} diasDoMesTodo
 * @param {Set<string>} diasComPlantao
 * @param {Set<string>} diasDeFolgaAprovada
 */
export function cumpreRodizio(diasDoMesTodo, diasComPlantao, diasDeFolgaAprovada) {
  const semanais = diasDoMesTodo.filter(
    (d) => !diasComPlantao.has(d) && !diasDeFolgaAprovada.has(d),
  );
  if (semanais.length < 2) return true;
  return new Set(semanais.map(diaDaSemana)).size >= 2;
}

/**
 * Corrige, depois da geração, quem ficou com as folgas semanais todas no mesmo
 * dia da semana (achado M1 da revisão final; design, "Rodízio da folga
 * semanal"). Para esse funcionário (X), troca um dia com um colega (Y): X
 * entra no lugar de Y num dia de folga semanal, e Y entra no lugar de X num dia
 * de plantão de X que cai em outro dia da semana. Ninguém muda de total de
 * plantões, e cada turno continua com as mesmas vagas (RN1, RN7).
 *
 * A troca só vale se, para X e Y:
 * - Y não tiver plantão nem folga aprovada no dia que recebe (RN2, RN3);
 * - nenhum dos dois passar do teto de dias seguidos da tentativa (RN4, D6);
 * - os dois ficarem no rodízio (RN5).
 * Sem troca possível, a escala fica como está. Função pura e determinística.
 *
 * @param {{ ano: number, mes: number, funcionarios: { id: number }[],
 *   folgasAprovadas?: { funcionarioId: number, data: string }[] }} entrada
 * @param {object[]} plantoes
 * @param {number} teto  dias seguidos permitidos na tentativa (RN4, D6)
 * @returns {object[]} os plantões, corrigidos quando preciso
 */
export function corrigirRodizio({ ano, mes, funcionarios, folgasAprovadas = [] }, plantoes, teto) {
  const dias = diasDoMes(ano, mes);
  const aprovadas = new Map(funcionarios.map(({ id }) => [id, new Set()]));
  for (const f of folgasAprovadas) aprovadas.get(f.funcionarioId)?.add(f.data);

  let atual = plantoes;
  for (const { id: x } of funcionarios) {
    const plantaoDeX = diasComPlantao(atual, x);
    if (cumpreRodizio(dias, plantaoDeX, aprovadas.get(x))) continue;
    atual = trocarUmDia(atual, x, plantaoDeX) ?? atual;
  }
  return atual;

  // Primeira troca válida, na ordem dos dias e dos plantões.
  function trocarUmDia(ps, x, plantaoDeX) {
    const semanais = dias.filter((d) => !plantaoDeX.has(d) && !aprovadas.get(x).has(d));
    for (const folga of semanais) {
      const plantoesDeX = ps.filter(
        (p) => p.funcionarioId === x && diaDaSemana(p.data) !== diaDaSemana(folga),
      );
      for (const vagaDoColega of ps.filter((p) => p.data === folga && p.funcionarioId != null)) {
        const y = vagaDoColega.funcionarioId;
        const plantaoDeY = diasComPlantao(ps, y);
        for (const plantaoX of plantoesDeX) {
          const dia = plantaoX.data;
          if (plantaoDeY.has(dia) || aprovadas.get(y)?.has(dia)) continue;
          const novoX = new Set(plantaoDeX);
          novoX.delete(dia);
          novoX.add(folga);
          const novoY = new Set(plantaoDeY);
          novoY.delete(folga);
          novoY.add(dia);
          if (
            maiorSequencia(dias, novoX) <= teto &&
            maiorSequencia(dias, novoY) <= teto &&
            cumpreRodizio(dias, novoX, aprovadas.get(x)) &&
            cumpreRodizio(dias, novoY, aprovadas.get(y) ?? new Set())
          ) {
            return ps.map((p) => {
              if (p === vagaDoColega) return { ...p, funcionarioId: x };
              if (p === plantaoX) return { ...p, funcionarioId: y };
              return p;
            });
          }
        }
      }
    }
    return null;
  }
}

function diasComPlantao(plantoes, id) {
  return new Set(plantoes.filter((p) => p.funcionarioId === id).map((p) => p.data));
}

// RN4: maior sequência de dias seguidos com plantão dentro do mês.
function maiorSequencia(dias, comPlantao) {
  let maior = 0;
  let atual = 0;
  for (const d of dias) {
    atual = comPlantao.has(d) ? atual + 1 : 0;
    maior = Math.max(maior, atual);
  }
  return maior;
}
