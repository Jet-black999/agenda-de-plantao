// Regras puras do pedido de folga (specs/004-pedir-folga, plan D-07).

/**
 * RN9: não pode haver dois pedidos para o mesmo dia. Contam só os status
 * PENDENTE e APROVADA (D-08); um pedido recusado não impede pedir de novo.
 * @param {{ data: string, status: string }[]} folgasDoFuncionario
 * @param {string} data  AAAA-MM-DD
 */
export function pedidoRepetido(folgasDoFuncionario, data) {
  return folgasDoFuncionario.some(
    (f) => f.data === data && (f.status === "PENDENTE" || f.status === "APROVADA"),
  );
}

/** RN10: só um pedido pendente pode ser aprovado ou recusado. */
export function podeDecidirPedido(folga) {
  return folga?.status === "PENDENTE";
}
