import { eq, desc } from 'drizzle-orm';
import { db } from './index.ts';
import { users, emailLogs, sheetLogs, githubWebhookEvents } from './schema.ts';

// Get or create a user in PostgreSQL based on Firebase UID
export async function getOrCreateUser(uid: string, email: string) {
  try {
    const result = await db.insert(users)
      .values({
        uid,
        email,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error("Database error in getOrCreateUser:", error);
    throw new Error("Failed to synchronize user with database.", { cause: error });
  }
}

// Log a Gmail email action
export async function logEmailAction(
  uid: string,
  recipient: string,
  subject: string,
  summary: string | null,
  status: string
) {
  try {
    // Resolve user.id first
    const userResult = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    let user = userResult[0];
    if (!user) {
      // Fallback: sync user
      user = await getOrCreateUser(uid, uid + '@simulated.com');
    }

    const result = await db.insert(emailLogs)
      .values({
        userId: user.id,
        recipient,
        subject,
        summary,
        status,
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error("Database error in logEmailAction:", error);
    throw new Error("Failed to log email action.", { cause: error });
  }
}

// Log a Google Sheets action
export async function logSheetAction(
  uid: string,
  spreadsheetId: string,
  title: string,
  actionType: string
) {
  try {
    // Resolve user.id first
    const userResult = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    let user = userResult[0];
    if (!user) {
      user = await getOrCreateUser(uid, uid + '@simulated.com');
    }

    const result = await db.insert(sheetLogs)
      .values({
        userId: user.id,
        spreadsheetId,
        title,
        actionType,
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error("Database error in logSheetAction:", error);
    throw new Error("Failed to log spreadsheet action.", { cause: error });
  }
}

// Fetch email logs for a specific user
export async function getEmailLogs(uid: string) {
  try {
    const userResult = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    const user = userResult[0];
    if (!user) return [];

    return await db.select()
      .from(emailLogs)
      .where(eq(emailLogs.userId, user.id))
      .orderBy(desc(emailLogs.createdAt))
      .limit(50);
  } catch (error) {
    console.error("Database error in getEmailLogs:", error);
    throw new Error("Failed to fetch email logs.", { cause: error });
  }
}

// Fetch Google Sheets activity logs for a specific user
export async function getSheetLogs(uid: string) {
  try {
    const userResult = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    const user = userResult[0];
    if (!user) return [];

    return await db.select()
      .from(sheetLogs)
      .where(eq(sheetLogs.userId, user.id))
      .orderBy(desc(sheetLogs.createdAt))
      .limit(50);
  } catch (error) {
    console.error("Database error in getSheetLogs:", error);
    throw new Error("Failed to fetch spreadsheet logs.", { cause: error });
  }
}

// Log a GitHub Webhook event
export async function logGithubWebhookEvent(
  event: string,
  action: string | null,
  repository: string | null,
  sender: string | null,
  payload: string
) {
  try {
    const result = await db.insert(githubWebhookEvents)
      .values({
        event,
        action,
        repository,
        sender,
        payload,
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error("Database error in logGithubWebhookEvent:", error);
    throw new Error("Failed to log GitHub webhook event.", { cause: error });
  }
}

// Fetch GitHub Webhook events
export async function getGithubWebhookEvents(limitNum = 50) {
  try {
    return await db.select()
      .from(githubWebhookEvents)
      .orderBy(desc(githubWebhookEvents.createdAt))
      .limit(limitNum);
  } catch (error) {
    console.error("Database error in getGithubWebhookEvents:", error);
    throw new Error("Failed to fetch GitHub webhook events.", { cause: error });
  }
}
