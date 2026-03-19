import { Router, type IRouter } from "express";
import { db, messagesTable } from "@workspace/db";
import { asc } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

const sendMessageBody = z.object({
  username: z.string().min(1).max(50),
  text: z.string().min(1).max(2000),
});

router.get("/messages", async (_req, res) => {
  const messages = await db
    .select()
    .from(messagesTable)
    .orderBy(asc(messagesTable.createdAt))
    .limit(200);

  res.json(
    messages.map((m) => ({
      id: m.id,
      username: m.username,
      text: m.text,
      createdAt: m.createdAt.toISOString(),
    }))
  );
});

router.post("/messages", async (req, res) => {
  const parsed = sendMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { username, text } = parsed.data;
  const [message] = await db
    .insert(messagesTable)
    .values({ username, text })
    .returning();

  res.status(201).json({
    id: message.id,
    username: message.username,
    text: message.text,
    createdAt: message.createdAt.toISOString(),
  });
});

export default router;
