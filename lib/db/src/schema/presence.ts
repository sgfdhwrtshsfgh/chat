import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const presenceTable = pgTable("presence", {
  username: text("username").primaryKey(),
  lastSeen: timestamp("last_seen", { withTimezone: true }).defaultNow().notNull(),
});

export type Presence = typeof presenceTable.$inferSelect;
