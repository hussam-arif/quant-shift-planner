// Tells the Prisma tool where our tables are described and which database to use.
// The address comes from the secret .env file, so it is never in the code.
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  // Empty while Vercel builds the app: building needs no database.
  datasource: { url: process.env.DIRECT_URL ?? "" },
});
