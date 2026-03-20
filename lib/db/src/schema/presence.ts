import { pgTable, text, timestamp, integer } from "drizzle-orm/pg-core";

export const presenceTable = pgTable("presence", {
  username: text("username").primaryKey(),
  lastSeen: timestamp("last_seen", { withTimezone: true }).defaultNow().notNull(),
  lastSeenMessageId: integer("last_seen_message_id"),
});

export type Presence = typeof presenceTable.$inferSelect;
