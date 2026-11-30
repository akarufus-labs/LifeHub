import { pgTable, serial, text, integer, timestamp, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { personsTable } from "./persons";
import { categoriesTable } from "./categories";

export const itemsTable = pgTable("items", {
  id: serial("id").primaryKey(),
  personId: integer("person_id").notNull().references(() => personsTable.id),
  categoryId: integer("category_id").notNull().references(() => categoriesTable.id),
  title: text("title").notNull(),
  notes: text("notes"),
  status: text("status").notNull().default("todo"),
  referenceNumber: text("reference_number"),
  contactName: text("contact_name"),
  contactPhone: text("contact_phone"),
  dueDate: date("due_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertItemSchema = createInsertSchema(itemsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertItem = z.infer<typeof insertItemSchema>;
export type Item = typeof itemsTable.$inferSelect;
