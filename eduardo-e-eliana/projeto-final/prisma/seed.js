// Grava os dados iniciais no banco de desenvolvimento.
// Uso: npm run db:seed (ou npx prisma db seed). Apaga os dados que já existem.
import { criarCliente } from "../src/lib/db.js";
import { SENHA_DO_SEED, semear } from "./dadosIniciais.js";

const db = criarCliente();
try {
  await semear(db);
  console.log(`Seed gravado. Senha de todos os usuários: ${SENHA_DO_SEED}`);
} finally {
  await db.$disconnect();
}
