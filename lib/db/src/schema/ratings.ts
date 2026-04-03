import { pgTable, text, timestamp, integer } from "drizzle-orm/pg-core";

export const ratingsTable = pgTable("ratings", {
  id: text("id").primaryKey(),
  matchId: text("match_id").notNull(),
  raterId: text("rater_id").notNull(),
  ratedUserId: text("rated_user_id").notNull(),
  score: integer("score").notNull(),
  ratingType: text("rating_type"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type InsertRating = typeof ratingsTable.$inferInsert;
export type Rating = typeof ratingsTable.$inferSelect;
