// Dados iniciais para desenvolvimento (tarefa 11 do plano): 1 administrador,
// 2 unidades, 1 gestor por unidade e 12 funcionários na primeira unidade.
// Todos os dados são fictícios. Os CPFs têm dígitos verificadores válidos, e os
// e-mails usam o domínio reservado exemplo.com.
import bcrypt from "bcryptjs";

// Senha de todos os usuários do seed. Só para desenvolvimento.
export const SENHA_DO_SEED = process.env.SENHA_INICIAL || "plantao123";

const UNIDADES = ["Unidade Centro", "Unidade Norte"];

const ADMIN = { nome: "Administração Geral", login: "admin", cpf: "12345600039" };

// Um gestor por unidade, na ordem de UNIDADES.
const GESTORES = [
  { nome: "Marina Rocha", login: "marina.rocha", cpf: "12346391905" },
  { nome: "Otávio Pires", login: "otavio.pires", cpf: "12347183834" },
];

// Funcionários da primeira unidade. Ana, Bruno e Carla aparecem nos exemplos
// da spec. "Ana Souza" e "Ana Lima" são o caso de homônimos do PRD.
const FUNCIONARIOS = [
  { nome: "Ana Souza", login: "ana.souza", cpf: "12347975773" },
  { nome: "Bruno Azevedo", login: "bruno.azevedo", cpf: "12348767600" },
  { nome: "Carla Mendes", login: "carla.mendes", cpf: "12349559548" },
  { nome: "Ana Lima", login: "ana.lima", cpf: "12350351408" },
  { nome: "Diego Martins", login: "diego.martins", cpf: "12351143337" },
  { nome: "Elisa Fonseca", login: "elisa.fonseca", cpf: "12351935276" },
  { nome: "Fábio Nogueira", login: "fabio.nogueira", cpf: "12352727103" },
  { nome: "Gabriela Torres", login: "gabriela.torres", cpf: "12353519040" },
  { nome: "Heitor Barbosa", login: "heitor.barbosa", cpf: "12354310960" },
  { nome: "Isabela Ramos", login: "isabela.ramos", cpf: "12355102805" },
  { nome: "João Pereira", login: "joao.pereira", cpf: "12355894710" },
  { nome: "Larissa Cardoso", login: "larissa.cardoso", cpf: "12356686657" },
];

/**
 * Apaga todos os dados do banco e grava os dados iniciais, numa transação.
 * Rodar de novo deixa o banco no mesmo estado.
 * @param {import("../src/generated/prisma/index.js").PrismaClient} db
 */
export async function semear(db) {
  // Um hash só para todos: a senha é a mesma, e o bcrypt é lento de propósito.
  const senhaHash = await bcrypt.hash(SENHA_DO_SEED, 10);
  let telefone = 11990000000;
  const usuario = ({ nome, login, cpf }, perfil, unidadeId = null) => ({
    nome,
    login,
    cpf,
    email: `${login}@exemplo.com`,
    telefone: String(++telefone),
    senhaHash,
    perfil,
    unidadeId,
  });

  await db.$transaction(async (tx) => {
    // Ordem das exclusões: primeiro quem aponta para os outros.
    await tx.plantao.deleteMany();
    await tx.escala.deleteMany();
    await tx.folga.deleteMany();
    await tx.usuario.deleteMany();
    await tx.unidade.deleteMany();

    const unidades = [];
    for (const nome of UNIDADES) {
      unidades.push(await tx.unidade.create({ data: { nome } }));
    }

    await tx.usuario.create({ data: usuario(ADMIN, "ADMIN") });
    for (const [indice, gestor] of GESTORES.entries()) {
      await tx.usuario.create({ data: usuario(gestor, "GESTOR", unidades[indice].id) });
    }
    for (const funcionario of FUNCIONARIOS) {
      await tx.usuario.create({ data: usuario(funcionario, "FUNCIONARIO", unidades[0].id) });
    }
  });
}
