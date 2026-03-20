import { Router, type IRouter } from "express";
import { db, presenceTable } from "@workspace/db";
import { gt } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

const ONLINE_THRESHOLD_MS = 45_000;

async function getPresenceData() {
  const threshold = new Date(Date.now() - ONLINE_THRESHOLD_MS);
  const rows = await db
    .select({
      username: presenceTable.username,
      lastSeenMessageId: presenceTable.lastSeenMessageId,
    })
    .from(presenceTable)
    .where(gt(presenceTable.lastSeen, threshold));
  const users = rows.map((r) => r.username);
  const seenBy: Record<string, number> = {};
  for (const r of rows) {
    if (r.lastSeenMessageId != null) {
      seenBy[r.username] = r.lastSeenMessageId;
    }
  }
  return { users, seenBy };
}

router.get("/presence", async (_req, res) => {
  const data = await getPresenceData();
  res.json(data);
});

router.post("/presence", async (req, res) => {
  const parsed = z
    .object({
      username: z.string().min(1).max(50),
      lastSeenMessageId: z.number().int().positive().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const { username, lastSeenMessageId } = parsed.data;
  await db
    .insert(presenceTable)
    .values({ username, lastSeen: new Date(), lastSeenMessageId: lastSeenMessageId ?? null })
    .onConflictDoUpdate({
      target: presenceTable.username,
      set: {
        lastSeen: new Date(),
        ...(lastSeenMessageId != null ? { lastSeenMessageId } : {}),
      },
    });

  const data = await getPresenceData();
  res.json(data);
});

export default router;
