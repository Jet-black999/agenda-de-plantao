// Verificador de regras usado pelos testes. A implementação fica em
// src/dominio/conferirEscala.js, porque o servidor também confere a escala
// antes de salvá-la (tarefa 13).
import { diasDoMes } from "@/dominio/datas";

export { contarLivres, violacoes } from "@/dominio/conferirEscala";

/**
 * RN5: ids de quem tem 2 ou mais folgas semanais (dias do mês sem plantão que
 * não são folga aprovada) e todas no mesmo dia da semana. Fica fora da
 * conferência do servidor, que cobre só RN1 a RN4 (spec, casos de borda).
 *
 * @param {{ ano: number, mes: number, plantoes: object[],
 *   funcionarios: { id: number }[], folgasAprovadas?: object[] }} escala
 * @returns {number[]}
 */
export function rodizioQuebrado({ ano, mes, plantoes, funcionarios, folgasAprovadas = [] }) {
  const dias = diasDoMes(ano, mes);
  const quebrados = [];
  for (const { id } of funcionarios) {
    const comPlantao = new Set(plantoes.filter((p) => p.funcionarioId === id).map((p) => p.data));
    const aprovadas = new Set(folgasAprovadas.filter((f) => f.funcionarioId === id).map((f) => f.data));
    const semanais = dias.filter((d) => !comPlantao.has(d) && !aprovadas.has(d));
    const diasDaSemana = new Set(semanais.map((d) => new Date(`${d}T00:00:00Z`).getUTCDay()));
    if (semanais.length >= 2 && diasDaSemana.size < 2) quebrados.push(id);
  }
  return quebrados;
}
