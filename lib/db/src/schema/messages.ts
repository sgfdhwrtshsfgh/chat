import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const messagesTable = pgTable("messages", {
  id: serial("id").primaryKey(),
  username: text("username").notNull(),
  text: text("text").notNull(),
  imageData: text("image_data"),
  type: text("type").notNull().default("message"),
  replyToId: integer("reply_to_id"),
  channel: text("channel").notNull().default("charlie-kirk"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertMessageSchema = createInsertSchema(messagesTable).omit({ id: true, createdAt: true });
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messagesTable.$inferSelect;
