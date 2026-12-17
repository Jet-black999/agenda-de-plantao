// Cliente Prisma com o adaptador do SQLite (Prisma 7 exige um adaptador).
// Em desenvolvimento e nos testes, o banco é um arquivo local (better-sqlite3).
// Em produção, na Vercel, o disco não guarda dados, então o banco é o Turso,
// um SQLite na nuvem, com o adaptador do libSQL. O schema é o mesmo.
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaLibSql } from "@prisma/adapter-libsql";
// Caminho relativo, e não "@/...", porque o seed (prisma/seed.js) roda no
// Node puro, que não conhece esse atalho.
import { PrismaClient } from "../generated/prisma/index.js";

export const URL_PADRAO = "file:./prisma/dev.db";

/**
 * Cria um cliente para o banco da URL dada: arquivo SQLite local ("file:...")
 * ou Turso ("libsql://...", com o token em TURSO_AUTH_TOKEN).
 * @param {string} url  ex.: "file:./prisma/dev.db"
 * @returns {PrismaClient}
 */
export function criarCliente(url = process.env.DATABASE_URL ?? URL_PADRAO) {
  const adapter = url.startsWith("file:")
    ? new PrismaBetterSqlite3({ url })
    : new PrismaLibSql({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  return new PrismaClient({ adapter });
}

// Um único cliente para a aplicação. Em desenvolvimento, o Next recarrega os
// módulos a cada mudança; guardar o cliente em globalThis evita abrir uma
// conexão nova a cada recarga.
export const db = globalThis.__agendaPlantaoDb ?? criarCliente();
if (process.env.NODE_ENV !== "production") globalThis.__agendaPlantaoDb = db;
