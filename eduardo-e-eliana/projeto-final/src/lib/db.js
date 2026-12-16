// Cliente Prisma com o adaptador do SQLite (Prisma 7 exige um adaptador).
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
// Caminho relativo, e não "@/...", porque o seed (prisma/seed.js) roda no
// Node puro, que não conhece esse atalho.
import { PrismaClient } from "../generated/prisma/index.js";

export const URL_PADRAO = "file:./prisma/dev.db";

/**
 * Cria um cliente para o banco SQLite da URL dada.
 * @param {string} url  ex.: "file:./prisma/dev.db"
 * @returns {PrismaClient}
 */
export function criarCliente(url = process.env.DATABASE_URL ?? URL_PADRAO) {
  return new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });
}

// Um único cliente para a aplicação. Em desenvolvimento, o Next recarrega os
// módulos a cada mudança; guardar o cliente em globalThis evita abrir uma
// conexão nova a cada recarga.
export const db = globalThis.__agendaPlantaoDb ?? criarCliente();
if (process.env.NODE_ENV !== "production") globalThis.__agendaPlantaoDb = db;
