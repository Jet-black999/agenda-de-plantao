// Validação de CPF pelos dígitos verificadores (RN13, critério 5.1).

/** Tira tudo o que não é dígito: "529.982.247-25" → "52998224725". */
export function somenteDigitos(texto) {
  return String(texto ?? "").replace(/\D/g, "");
}

// Dígito verificador dos `quantidade` primeiros dígitos: pesos de
// quantidade + 1 até 2; dígito = (soma × 10) mod 11, e 10 vira 0.
function digitoVerificador(digitos, quantidade) {
  let soma = 0;
  for (let i = 0; i < quantidade; i++) {
    soma += Number(digitos[i]) * (quantidade + 1 - i);
  }
  return ((soma * 10) % 11) % 10;
}

/**
 * @param {string} cpf  com ou sem pontuação
 * @returns {boolean}
 */
export function cpfValido(cpf) {
  const digitos = somenteDigitos(cpf);
  if (digitos.length !== 11 || /^(\d)\1{10}$/.test(digitos)) return false;
  return (
    digitoVerificador(digitos, 9) === Number(digitos[9]) &&
    digitoVerificador(digitos, 10) === Number(digitos[10])
  );
}
