import { pgTable, text, integer, primaryKey } from "drizzle-orm/pg-core";
import { messagesTable } from "./messages";

export const reactionsTable = pgTable(
  "reactions",
  {
    messageId: integer("message_id")
      .notNull()
      .references(() => messagesTable.id, { onDelete: "cascade" }),
    username: text("username").notNull(),
    emoji: text("emoji").notNull(),
  },
  (t) => [primaryKey({ columns: [t.messageId, t.username, t.emoji] })]
);

export type Reaction = typeof reactionsTable.$inferSelect;
