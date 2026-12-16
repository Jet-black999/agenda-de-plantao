import { describe, expect, it } from "vitest";
import { normalizarCadastro, validarCadastro } from "@/dominio/cadastro";

// Tarefas 15 e 16: validação do formulário de pessoa (gestor ou funcionário),
// com as mensagens do protótipo (Main.dc.html, validar()). A unicidade de CPF,
// e-mail e login é conferida no banco (src/lib/cadastros.js).

const valido = {
  nome: "Paula Moreira",
  cpf: "529.982.247-25",
  email: "Paula@Exemplo.com ",
  telefone: "(11) 98765-4321",
  login: " Paula.Moreira ",
  senha: "segredo1",
};

describe("normalizarCadastro", () => {
  it("guarda CPF e telefone só com dígitos, e-mail e login em minúsculas e sem espaços", () => {
    expect(normalizarCadastro(valido)).toEqual({
      nome: "Paula Moreira",
      cpf: "52998224725",
      email: "paula@exemplo.com",
      telefone: "11987654321",
      login: "paula.moreira",
    });
  });
});

describe("validarCadastro", () => {
  it("um cadastro novo completo não tem erros", () => {
    expect(validarCadastro(valido, { novo: true })).toEqual({});
  });

  it("CPF com dígito verificador errado: 'CPF inválido' (5.1)", () => {
    expect(validarCadastro({ ...valido, cpf: "529.982.247-26" }, { novo: true })).toEqual({
      cpf: "CPF inválido",
    });
  });

  it("aponta cada campo com problema, com a mensagem do protótipo", () => {
    const erros = validarCadastro(
      { nome: "Jo", cpf: "111.111.111-11", email: "paula@", telefone: "1234", login: "p a", senha: "123" },
      { novo: true },
    );
    expect(erros).toEqual({
      nome: "Informe o nome completo.",
      cpf: "CPF inválido",
      email: "Informe um e-mail válido, como nome@empresa.com.br.",
      telefone: "Informe o telefone com DDD (10 ou 11 dígitos).",
      login: "Use ao menos 3 letras ou números, sem espaços.",
      senha: "A senha precisa ter pelo menos 4 caracteres.",
    });
  });

  it("na edição, a senha não é pedida (a troca de senha está fora do MVP)", () => {
    const { senha: _senha, ...semSenha } = valido;
    expect(validarCadastro(semSenha, { novo: false })).toEqual({});
  });

  it("campos ausentes viram erro, sem quebrar", () => {
    expect(Object.keys(validarCadastro({}, { novo: true })).sort()).toEqual(
      ["cpf", "email", "login", "nome", "senha", "telefone"],
    );
  });
});
