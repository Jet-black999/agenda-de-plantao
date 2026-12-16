// Ajuste de um dia da escala depois que uma folga passa a valer (RN11; design,
// "Ajuste de um dia"; specs/004-pedir-folga/plan.md, seção 2.3.3).
// Função pura: devolve uma escala nova e não muda a recebida.

import { diasDoMes } from "./datas.js";
import { diasSeguidosAntes, estaDisponivel, TETO_DIAS_SEGUIDOS } from "./disponibilidade.js";
import { motivoVagaLivre } from "./vagaLivre.js";

function diaDaSemana(data) {
  const [ano, mes, dia] = data.split("-").map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay();
}

/**
 * RN5: as folgas semanais (dias do mês sem plantão que não são folga
 * aprovada) caem em pelo menos 2 dias da semana diferentes. Quem tem menos de
 * 2 folgas semanais no mês não tem rodízio a cumprir.
 */
function cumpreRodizio(diasDoMesTodo, diasComPlantao, diasDeFolgaAprovada) {
  const semanais = diasDoMesTodo.filter(
    (d) => !diasComPlantao.has(d) && !diasDeFolgaAprovada.has(d),
  );
  if (semanais.length < 2) return true;
  return new Set(semanais.map(diaDaSemana)).size >= 2;
}

/**
 * Tira o funcionário do dia e põe um substituto, seguindo RN2 a RN6. Sem
 * substituto, a vaga fica LIVRE com o motivo da RN7. Os outros dias não mudam.
 *
 * @param {object} escala  { ano, mes, plantoes, funcionarios, folgasAprovadas } (D-09);
 *   folgasAprovadas já inclui a folga nova de quem sai
 * @param {string} data  AAAA-MM-DD
 * @param {number} funcionarioId  quem sai
 * @returns {object} a escala com os plantões do dia ajustados
 */
export function ajustarDia(escala, data, funcionarioId) {
  const { ano, mes, plantoes, funcionarios, folgasAprovadas } = escala;

  // 1. A vaga de quem sai. Sem plantão no dia, nada muda (RF-10).
  const indiceVaga = plantoes.findIndex(
    (p) => p.data === data && p.funcionarioId === funcionarioId,
  );
  if (indiceVaga === -1) return escala;

  // Datas com plantão de cada funcionário, sem a vaga de quem sai.
  const diasComPlantao = new Map(funcionarios.map((f) => [f.id, new Set()]));
  plantoes.forEach((p, i) => {
    if (i !== indiceVaga && p.funcionarioId != null) {
      diasComPlantao.get(p.funcionarioId)?.add(p.data);
    }
  });
  const folgasDe = (id) =>
    new Set(folgasAprovadas.filter((f) => f.funcionarioId === id).map((f) => f.data));
  const todosOsDias = diasDoMes(ano, mes);

  // 3. Candidatos: ativos, sem folga aprovada na data, sem plantão no dia, sem
  // passar de 6 dias seguidos contando antes e depois (RN2 a RN4, D-10, D-22),
  // e sem quebrar o próprio rodízio ao entrar (RN5, D-23).
  const candidatos = funcionarios.filter((funcionario) => {
    const dias = diasComPlantao.get(funcionario.id);
    if (
      !estaDisponivel({
        funcionario,
        data,
        folgasAprovadas,
        diasComPlantao: dias,
        limite: TETO_DIAS_SEGUIDOS,
      })
    ) {
      return false;
    }
    return cumpreRodizio(todosOsDias, new Set([...dias, data]), folgasDe(funcionario.id));
  });

  // 4. RN6 no ajuste: menos plantões no mês; no empate, menos dias seguidos
  // antes da data; depois, a ordem do cadastro (id).
  candidatos.sort((a, b) => {
    const diasA = diasComPlantao.get(a.id);
    const diasB = diasComPlantao.get(b.id);
    return (
      diasA.size - diasB.size ||
      diasSeguidosAntes(diasA, data) - diasSeguidosAntes(diasB, data) ||
      a.id - b.id
    );
  });

  // 5 e 6. O primeiro entra; sem ninguém, a vaga fica LIVRE com o motivo (RN7).
  const vaga = plantoes[indiceVaga];
  const substituto = candidatos[0];
  const novaVaga = substituto
    ? { data, turno: vaga.turno, funcionarioId: substituto.id, status: "OCUPADO", motivo: null }
    : {
        data,
        turno: vaga.turno,
        funcionarioId: null,
        status: "LIVRE",
        motivo: motivoVagaLivre(funcionarios.filter((f) => f.ativo === true).length),
      };

  // 7. Os outros plantões ficam como estavam (RF-09).
  return { ...escala, plantoes: plantoes.map((p, i) => (i === indiceVaga ? novaVaga : p)) };
}
