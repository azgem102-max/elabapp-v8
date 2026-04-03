import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { usersTable, matchPlayersTable, matchesTable, ratingsTable } from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import type { JwtPayload } from "../lib/auth";

const router: IRouter = Router();

type AuthRequest = Request & { user: JwtPayload };

function getParam(param: string | string[]): string {
  return Array.isArray(param) ? param[0]! : param;
}

async function computeUserProfile(userId: string) {
  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, userId),
  });

  const allPlayerRows = await db
    .select({ count: sql<number>`count(*)` })
    .from(matchPlayersTable)
    .where(eq(matchPlayersTable.userId, userId));

  const externalPlayerRows = await db
    .select({ attended: matchPlayersTable.attended })
    .from(matchPlayersTable)
    .innerJoin(matchesTable, eq(matchPlayersTable.matchId, matchesTable.id))
    .where(and(
      eq(matchPlayersTable.userId, userId),
      sql`${matchesTable.organizerId} != ${userId}`,
    ));

  const ratingRows = await db
    .select()
    .from(ratingsTable)
    .where(eq(ratingsTable.ratedUserId, userId));

  const VALID_TYPES = ["artist", "rock", "bolt"] as const;
  const BADGE_THRESHOLD = 3;

  const ratingCounts = { artist: 0, rock: 0, bolt: 0 };
  for (const r of ratingRows) {
    if (r.ratingType === "artist") ratingCounts.artist++;
    else if (r.ratingType === "rock") ratingCounts.rock++;
    else if (r.ratingType === "bolt") ratingCounts.bolt++;
  }

  const badges = VALID_TYPES.filter((t) => ratingCounts[t] >= BADGE_THRESHOLD);

  const matchesPlayed = Number(allPlayerRows[0]?.count ?? 0);
  const externalJ = externalPlayerRows.length;
  const externalA = externalPlayerRows.filter((r) => r.attended).length;

  let reliability: number | null = null;
  if (externalJ > 0) {
    const attendanceScore = Math.round((externalA / externalJ) * 100);
    const totalRatingCount = ratingCounts.artist + ratingCounts.rock + ratingCounts.bolt;
    const ratingBonus = Math.min(10, Math.round(totalRatingCount * 0.5));
    reliability = Math.min(100, attendanceScore + ratingBonus);
  } else if (ratingCounts.artist + ratingCounts.rock + ratingCounts.bolt > 0) {
    const totalRatingCount = ratingCounts.artist + ratingCounts.rock + ratingCounts.bolt;
    reliability = Math.min(100, 50 + Math.round(totalRatingCount * 2));
  }

  let sports: string[] = [];
  try {
    if (user?.sports) sports = JSON.parse(user.sports);
  } catch {}

  let sportProfiles: Record<string, { sport: string; skillLevel: string; position: string }> = {};
  try {
    if (user?.sportProfiles) sportProfiles = JSON.parse(user.sportProfiles);
  } catch {}

  return {
    id: user?.id ?? userId,
    name: user?.name ?? "مستخدم",
    phone: user?.phone ?? "",
    avatarUrl: user?.avatarUrl ?? null,
    sports,
    skillLevel: user?.skillLevel ?? null,
    sportProfiles,
    reliability,
    matchesPlayed,
    badges,
    rating: ratingCounts,
  };
}

router.get("/users/me", requireAuth, async (req: AuthRequest, res: Response) => {
  const profile = await computeUserProfile(req.user.userId);
  res.json({ success: true, user: profile });
});

const VALID_SPORTS = ["football", "padel", "tennis"];
const VALID_SKILL_LEVELS = ["مبتدئ", "متوسط", "محترف"];

router.patch("/users/me", requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.user.userId;
  const body = req.body as {
    name?: string;
    avatarUrl?: string | null;
    sports?: string[];
    skillLevel?: string;
    sportProfiles?: Record<string, { sport: string; skillLevel: string; position: string }>;
  };

  const updates: Record<string, unknown> = {};

  if (body.name !== undefined) {
    if (typeof body.name !== "string" || !body.name.trim()) {
      res.status(400).json({ success: false, error: "الاسم مطلوب" });
      return;
    }
    updates.name = body.name.trim();
  }

  if (body.avatarUrl !== undefined) {
    if (body.avatarUrl !== null && typeof body.avatarUrl !== "string") {
      res.status(400).json({ success: false, error: "رابط الصورة غير صالح" });
      return;
    }
    updates.avatarUrl = body.avatarUrl;
  }

  if (body.sports !== undefined) {
    if (!Array.isArray(body.sports) || !body.sports.every((s) => typeof s === "string" && VALID_SPORTS.includes(s))) {
      res.status(400).json({ success: false, error: "الرياضات المختارة غير صالحة" });
      return;
    }
    updates.sports = JSON.stringify(body.sports);
  }

  if (body.skillLevel !== undefined) {
    if (typeof body.skillLevel !== "string" || !VALID_SKILL_LEVELS.includes(body.skillLevel)) {
      res.status(400).json({ success: false, error: "مستوى المهارة غير صالح" });
      return;
    }
    updates.skillLevel = body.skillLevel;
  }

  if (body.sportProfiles !== undefined) {
    if (typeof body.sportProfiles !== "object" || body.sportProfiles === null || Array.isArray(body.sportProfiles)) {
      res.status(400).json({ success: false, error: "ملفات الرياضات غير صالحة" });
      return;
    }
    const invalidEntry = Object.entries(body.sportProfiles).find(([key, val]) => {
      if (!VALID_SPORTS.includes(key)) return true;
      if (typeof val !== "object" || val === null) return true;
      if (val.skillLevel !== undefined && !VALID_SKILL_LEVELS.includes(val.skillLevel)) return true;
      if (val.position !== undefined && (typeof val.position !== "string" || val.position.length > 100)) return true;
      return false;
    });
    if (invalidEntry) {
      res.status(400).json({ success: false, error: "بيانات الملف الرياضي غير صالحة" });
      return;
    }
    updates.sportProfiles = JSON.stringify(body.sportProfiles);
  }

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ success: false, error: "لا توجد بيانات للتحديث" });
    return;
  }

  updates.updatedAt = new Date();

  await db
    .update(usersTable)
    .set(updates)
    .where(eq(usersTable.id, userId));

  const profile = await computeUserProfile(userId);
  res.json({ success: true, user: profile });
});

router.get("/users/:id", requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = getParam(req.params["id"] as string);

  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, userId),
  });

  if (!user) {
    res.status(404).json({ success: false, error: "المستخدم غير موجود" });
    return;
  }

  const totalJoined = await db
    .select({ count: sql<number>`count(*)` })
    .from(matchPlayersTable)
    .where(eq(matchPlayersTable.userId, userId));

  const attendedCount = await db
    .select({ count: sql<number>`count(*)` })
    .from(matchPlayersTable)
    .where(and(eq(matchPlayersTable.userId, userId), eq(matchPlayersTable.attended, true)));

  const joined = Number(totalJoined[0]?.count ?? 0);
  const attended = Number(attendedCount[0]?.count ?? 0);
  const reliability = joined > 0 ? Math.round((attended / joined) * 100) : null;

  res.json({
    success: true,
    user: {
      id: user.id,
      phone: user.phone,
      name: user.name,
      avatarUrl: user.avatarUrl,
      reliability,
      matchCount: joined,
      attendedCount: attended,
    },
  });
});

export default router;
