import {
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

export const links = pgTable(
  "links",
  {
    id: serial("id").primaryKey(),
    code: varchar("code", { length: 32 }).notNull().unique(),
    url: text("url").notNull(),
    ownerId: varchar("owner_id", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("links_owner_idx").on(t.ownerId)],
);

export const clicks = pgTable(
  "clicks",
  {
    id: serial("id").primaryKey(),
    linkId: integer("link_id")
      .notNull()
      .references(() => links.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    country: varchar("country", { length: 2 }),
    city: varchar("city", { length: 120 }),
    device: varchar("device", { length: 16 }).notNull().default("desktop"),
    browser: varchar("browser", { length: 32 }).notNull().default("Other"),
    os: varchar("os", { length: 32 }).notNull().default("Other"),
    referrer: varchar("referrer", { length: 255 }),
  },
  (t) => [index("clicks_link_time_idx").on(t.linkId, t.createdAt)],
);

export type Link = typeof links.$inferSelect;
export type Click = typeof clicks.$inferSelect;
