import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

// Define the 'users' table.
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// Define Gmail logs table
export const emailLogs = pgTable('email_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  recipient: text('recipient').notNull(),
  subject: text('subject').notNull(),
  summary: text('summary'),
  status: text('status').notNull(), // "SENT", "DRAFTED", etc.
  createdAt: timestamp('created_at').defaultNow(),
});

// Define Google Sheets logs table
export const sheetLogs = pgTable('sheet_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  spreadsheetId: text('spreadsheet_id').notNull(),
  title: text('title').notNull(),
  actionType: text('action_type').notNull(), // "CREATE", "READ", "WRITE"
  createdAt: timestamp('created_at').defaultNow(),
});

// Define GitHub webhook events table
export const githubWebhookEvents = pgTable('github_webhook_events', {
  id: serial('id').primaryKey(),
  event: text('event').notNull(), // e.g. "push", "pull_request", "issues"
  action: text('action'), // e.g. "opened", "closed", "created" (if any)
  repository: text('repository'), // e.g. "user/repo"
  sender: text('sender'), // GitHub login of sender
  payload: text('payload').notNull(), // Full JSON payload stringified
  createdAt: timestamp('created_at').defaultNow(),
});

// Define relationships for the 'users' table.
export const usersRelations = relations(users, ({ many }) => ({
  emailLogs: many(emailLogs),
  sheetLogs: many(sheetLogs),
}));

// Define relationships for 'emailLogs'.
export const emailLogsRelations = relations(emailLogs, ({ one }) => ({
  user: one(users, {
    fields: [emailLogs.userId],
    references: [users.id],
  }),
}));

// Define relationships for 'sheetLogs'.
export const sheetLogsRelations = relations(sheetLogs, ({ one }) => ({
  user: one(users, {
    fields: [sheetLogs.userId],
    references: [users.id],
  }),
}));
