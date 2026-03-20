import { Router, type IRouter } from "express";
import { db, messagesTable, reactionsTable } from "@workspace/db";
import { asc, inArray } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

const sendMessageBody = z.object({
  username: z.string().min(1).max(50),
  text: z.string().max(2000),
  imageData: z.string().nullable().optional(),
  type: z.enum(["message", "join"]).optional().default("message"),
  replyToId: z.number().int().positive().nullable().optional(),
}).refine(
  (data) =>
    data.type === "join" ||
    data.text.trim().length > 0 ||
    (data.imageData != null && data.imageData.length > 0),
  { message: "Message must have text or an image" }
);

router.get("/messages", async (_req, res) => {
  const messages = await db
    .select()
    .from(messagesTable)
    .orderBy(asc(messagesTable.createdAt))
    .limit(200);

  const messageIds = messages.map((m) => m.id);

  const allReactions =
    messageIds.length > 0
      ? await db
          .select()
          .from(reactionsTable)
          .where(inArray(reactionsTable.messageId, messageIds))
      : [];

  const reactionsByMessage: Record<number, Record<string, string[]>> = {};
  for (const r of allReactions) {
    if (!reactionsByMessage[r.messageId]) reactionsByMessage[r.messageId] = {};
    if (!reactionsByMessage[r.messageId][r.emoji]) reactionsByMessage[r.messageId][r.emoji] = [];
    reactionsByMessage[r.messageId][r.emoji].push(r.username);
  }

  const messageMap: Record<number, { id: number; username: string; text: string; imageData: string | null }> = {};
  for (const m of messages) {
    messageMap[m.id] = { id: m.id, username: m.username, text: m.text, imageData: m.imageData ?? null };
  }

  res.json(
    messages.map((m) => ({
      id: m.id,
      username: m.username,
      text: m.text,
      imageData: m.imageData ?? null,
      type: m.type as "message" | "join",
      replyToId: m.replyToId ?? null,
      replyTo: m.replyToId != null ? (messageMap[m.replyToId] ?? null) : null,
      createdAt: m.createdAt.toISOString(),
      reactions: reactionsByMessage[m.id] ?? {},
    }))
  );
});

router.post("/messages", async (req, res) => {
  const parsed = sendMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { username, text, imageData, type, replyToId } = parsed.data;
  const [message] = await db
    .insert(messagesTable)
    .values({ username, text, imageData: imageData ?? null, type, replyToId: replyToId ?? null })
    .returning();

  res.status(201).json({
    id: message.id,
    username: message.username,
    text: message.text,
    imageData: message.imageData ?? null,
    type: message.type as "message" | "join",
    replyToId: message.replyToId ?? null,
    replyTo: null,
    createdAt: message.createdAt.toISOString(),
    reactions: {},
  });
});

export default router;
