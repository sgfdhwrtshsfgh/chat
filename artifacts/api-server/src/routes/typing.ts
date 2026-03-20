import { Router, type IRouter } from "express";
import { z } from "zod";

const router: IRouter = Router();

// In-memory: no persistence needed for ephemeral typing state
const typingMap = new Map<string, number>(); // username -> timestamp ms

const TYPING_TIMEOUT_MS = 4000;

router.post("/typing", (req, res) => {
  const parsed = z.object({ username: z.string().min(1).max(50) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  typingMap.set(parsed.data.username, Date.now());
  res.json({ ok: true });
});

router.get("/typing", (_req, res) => {
  const threshold = Date.now() - TYPING_TIMEOUT_MS;
  const users: string[] = [];
  for (const [username, ts] of typingMap.entries()) {
    if (ts > threshold) {
      users.push(username);
    } else {
      typingMap.delete(username);
    }
  }
  res.json({ users });
});

export default router;
