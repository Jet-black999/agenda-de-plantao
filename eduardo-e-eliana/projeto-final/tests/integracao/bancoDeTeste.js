// Banco SQLite de teste: um arquivo novo e temporário por chamada, com as
// migrações de prisma/migrations aplicadas em ordem. Cada arquivo de teste
// tem o seu banco, e os testes não dependem do prisma/dev.db.

import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { criarCliente } from "@/lib/db";

const PASTA_MIGRACOES = join(import.meta.dirname, "../../prisma/migrations");

function aplicarMigracoes(arquivo) {
  const sqlite = new Database(arquivo);
  const migracoes = readdirSync(PASTA_MIGRACOES, { withFileTypes: true })
    .filter((item) => item.isDirectory())
    .map((item) => item.name)
    .sort();
  for (const nome of migracoes) {
    sqlite.exec(readFileSync(join(PASTA_MIGRACOES, nome, "migration.sql"), "utf8"));
  }
  sqlite.close();
}

/**
 * Cria um banco de teste vazio, com o esquema atual.
 * @returns {Promise<{ db: import("@prisma/client").PrismaClient, apagar: () => Promise<void> }>}
 */
export async function criarBancoDeTeste() {
  const pasta = mkdtempSync(join(tmpdir(), "agenda-plantao-"));
  const arquivo = join(pasta, "teste.db");
  aplicarMigracoes(arquivo);
  const db = criarCliente(`file:${arquivo}`);
  return {
    db,
    apagar: async () => {
      await db.$disconnect();
      rmSync(pasta, { recursive: true, force: true });
    },
  };
}
