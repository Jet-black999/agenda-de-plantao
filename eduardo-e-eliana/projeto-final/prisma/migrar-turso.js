// Aplica as migrações de prisma/migrations no banco do Turso (produção).
// O `prisma migrate` só trabalha com o arquivo SQLite local, então este
// roteiro executa os mesmos migration.sql, em ordem, e anota cada um na
// tabela _migracoes_aplicadas para não repetir.
// Uso: DATABASE_URL=libsql://... TURSO_AUTH_TOKEN=... npm run db:migrar-turso
import { readdir, readFile } from "node:fs/promises";
import { createClient } from "@libsql/client";

const url = process.env.DATABASE_URL;
if (!url?.startsWith("libsql://")) {
  throw new Error("Defina DATABASE_URL com a URL libsql:// do banco no Turso.");
}

const banco = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
const pasta = new URL("./migrations/", import.meta.url);

await banco.execute(
  "CREATE TABLE IF NOT EXISTS _migracoes_aplicadas (nome TEXT PRIMARY KEY, aplicada_em TEXT NOT NULL)",
);
const { rows } = await banco.execute("SELECT nome FROM _migracoes_aplicadas");
const aplicadas = new Set(rows.map((linha) => linha.nome));

const migracoes = (await readdir(pasta, { withFileTypes: true }))
  .filter((item) => item.isDirectory())
  .map((item) => item.name)
  .sort();

for (const nome of migracoes) {
  if (aplicadas.has(nome)) {
    console.log(`já aplicada: ${nome}`);
    continue;
  }
  const sql = await readFile(new URL(`${nome}/migration.sql`, pasta), "utf8");
  await banco.executeMultiple(sql);
  await banco.execute({
    sql: "INSERT INTO _migracoes_aplicadas (nome, aplicada_em) VALUES (?, ?)",
    args: [nome, new Date().toISOString()],
  });
  console.log(`aplicada: ${nome}`);
}
banco.close();
