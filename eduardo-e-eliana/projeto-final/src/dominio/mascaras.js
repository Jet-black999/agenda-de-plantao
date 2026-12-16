// CPF e telefone são guardados só com dígitos e mostrados formatados,
// como no protótipo (mascaraCPF e mascaraTel).

/** "52998224725" → "529.982.247-25" */
export function mascaraCpf(cpf) {
  return String(cpf).replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
}

/** "11990000001" → "(11) 99000-0001"; "1134567890" → "(11) 3456-7890" */
export function mascaraTelefone(telefone) {
  return String(telefone).replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
}
