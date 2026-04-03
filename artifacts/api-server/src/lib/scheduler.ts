import { db } from "@workspace/db";
import { matchesTable, matchPlayersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { sendNotification } from "./push";

const sentReminders = new Set<string>();

async function checkMatchReminders(): Promise<void> {
  const now = new Date();
  const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);
  const twoHoursLater = new Date(now.getTime() + 2 * 60 * 60 * 1000);

  const matches = await db.select().from(matchesTable);

  for (const match of matches) {
    const matchDate = new Date(`${match.date}T${match.time}:00`);

    if (matchDate > oneHourLater || matchDate < now) continue;
    if (matchDate > twoHoursLater) continue;

    const reminderKey = `reminder_${match.id}`;
    if (sentReminders.has(reminderKey)) continue;

    sentReminders.add(reminderKey);

    const players = await db
      .select()
      .from(matchPlayersTable)
      .where(eq(matchPlayersTable.matchId, match.id));

    for (const player of players) {
      await sendNotification(
        player.userId,
        "match",
        "تذكير بالمباراة ⏰",
        `مباراة "${match.title}" ستبدأ خلال ساعة في ${match.venue}`,
        match.id,
      );
    }
  }
}

export function startScheduler(): void {
  setInterval(() => {
    checkMatchReminders().catch(() => {});
  }, 5 * 60 * 1000);
}
