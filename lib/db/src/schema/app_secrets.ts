import { pgTable, text } from "drizzle-orm/pg-core";

export const appSecretsTable = pgTable("app_secrets", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export type AppSecret = typeof appSecretsTable.$inferSelect;
