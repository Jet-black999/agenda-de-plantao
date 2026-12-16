// Resumo do mês mostrado ao gestor no topo da escala (protótipo,
// Main.dc.html): dias completos, turnos incompletos e vagas livres.

/**
 * @param {{ data: string, turno: string, status: string }[]} plantoes
 * @param {string[]} dias  as datas do mês (diasDoMes)
 * @returns {{ diasCompletos: number, turnosIncompletos: number, vagasLivres: number }}
 */
export function resumirMes(plantoes, dias) {
  const livres = plantoes.filter((p) => p.status === "LIVRE");
  const diasComLivre = new Set(livres.map((p) => p.data));
  const turnosComLivre = new Set(livres.map((p) => `${p.data}|${p.turno}`));
  return {
    diasCompletos: dias.filter((d) => !diasComLivre.has(d)).length,
    turnosIncompletos: turnosComLivre.size,
    vagasLivres: livres.length,
  };
}
