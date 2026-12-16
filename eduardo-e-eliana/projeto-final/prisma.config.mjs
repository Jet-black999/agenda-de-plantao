// Configuração do Prisma 7. O banco de desenvolvimento é prisma/dev.db; para
// usar outro, defina DATABASE_URL (por exemplo, file:./prisma/outro.db).
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node prisma/seed.js",
  },
  datasource: {
    url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
  },
});
