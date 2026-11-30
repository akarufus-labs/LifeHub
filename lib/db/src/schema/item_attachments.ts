import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { itemsTable } from "./items";

export const itemAttachmentsTable = pgTable("item_attachments", {
  id: serial("id").primaryKey(),
  itemId: integer("item_id").notNull().references(() => itemsTable.id, { onDelete: "cascade" }),
  filename: text("filename").notNull(),
  objectPath: text("object_path").notNull(),
  contentType: text("content_type").notNull(),
  size: integer("size").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type ItemAttachment = typeof itemAttachmentsTable.$inferSelect;
export type InsertItemAttachment = typeof itemAttachmentsTable.$inferInsert;
