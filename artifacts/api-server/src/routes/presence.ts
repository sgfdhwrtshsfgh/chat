import { Router, type IRouter } from "express";
import { db, presenceTable } from "@workspace/db";
import { gt } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

const ONLINE_THRESHOLD_MS = 45_000;

async function getOnlineUsers() {
  const threshold = new Date(Date.now() - ONLINE_THRESHOLD_MS);
  const rows = await db
    .select({ username: presenceTable.username })
    .from(presenceTable)
    .where(gt(presenceTable.lastSeen, threshold));
  return rows.map((r) => r.username);
}

router.get("/presence", async (_req, res) => {
  const users = await getOnlineUsers();
  res.json({ users });
});

router.post("/presence", async (req, res) => {
  const parsed = z.object({ username: z.string().min(1).max(50) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const { username } = parsed.data;
  await db
    .insert(presenceTable)
    .values({ username, lastSeen: new Date() })
    .onConflictDoUpdate({
      target: presenceTable.username,
      set: { lastSeen: new Date() },
    });

  const users = await getOnlineUsers();
  res.json({ users });
});

export default router;
