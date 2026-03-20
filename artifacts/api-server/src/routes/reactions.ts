import { Router, type IRouter } from "express";
import { db, reactionsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

const reactBody = z.object({
  username: z.string().min(1).max(50),
  emoji: z.string().min(1).max(10),
});

// Toggle a reaction on a message
router.post("/messages/:id/react", async (req, res) => {
  const messageId = parseInt(req.params.id, 10);
  if (isNaN(messageId)) {
    res.status(400).json({ error: "Invalid message id" });
    return;
  }

  const parsed = reactBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const { username, emoji } = parsed.data;

  // Check if reaction already exists
  const existing = await db
    .select()
    .from(reactionsTable)
    .where(
      and(
        eq(reactionsTable.messageId, messageId),
        eq(reactionsTable.username, username),
        eq(reactionsTable.emoji, emoji)
      )
    );

  if (existing.length > 0) {
    // Remove it (toggle off)
    await db
      .delete(reactionsTable)
      .where(
        and(
          eq(reactionsTable.messageId, messageId),
          eq(reactionsTable.username, username),
          eq(reactionsTable.emoji, emoji)
        )
      );
    res.json({ action: "removed" });
  } else {
    // Add it (toggle on)
    await db.insert(reactionsTable).values({ messageId, username, emoji });
    res.json({ action: "added" });
  }
});

export default router;
