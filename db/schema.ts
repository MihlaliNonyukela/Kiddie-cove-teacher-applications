import { integer, real, sqliteTable, text, index } from "drizzle-orm/sqlite-core";

// An unfinished upload has no contact details or written answers.
export const uploads = sqliteTable("uploads", {
  id: text("id").primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  uploadId: text("upload_id").notNull(),
  bytes: integer("bytes").notNull(),
  created: integer("created").notNull(),
  source: text("source").notNull(),
}, table => [index("uploads_created").on(table.created)]);

export const applications = sqliteTable("applications", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  questionSet: text("question_set").notNull().default("intro"),
  experience: text("experience").notNull(),
  play: text("play").notNull(),
  support: text("support").notNull(),
  contentType: text("content_type").notNull(),
  duration: real("duration").notNull(),
  consentAt: integer("consent_at").notNull(),
}, table => [index("applications_created").on(table.consentAt)]);
