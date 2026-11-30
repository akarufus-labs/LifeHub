import { Router, type IRouter } from "express";
import { db, itemAttachmentsTable, itemsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

router.get("/:id/attachments", async (req, res) => {
  const itemId = Number(req.params.id);
  if (isNaN(itemId)) {
    res.status(400).json({ error: "Invalid item ID" });
    return;
  }

  try {
    const attachments = await db
      .select()
      .from(itemAttachmentsTable)
      .where(eq(itemAttachmentsTable.itemId, itemId))
      .orderBy(itemAttachmentsTable.createdAt);

    res.json(attachments);
  } catch (error) {
    console.error("Error listing attachments:", error);
    res.status(500).json({ error: "Failed to list attachments" });
  }
});

router.post("/:id/attachments", async (req, res) => {
  const itemId = Number(req.params.id);
  if (isNaN(itemId)) {
    res.status(400).json({ error: "Invalid item ID" });
    return;
  }

  const { filename, objectPath, contentType, size } = req.body;

  if (!filename || !objectPath || !contentType || size === undefined || size === null) {
    res.status(400).json({ error: "filename, objectPath, contentType, and size are required" });
    return;
  }

  if (typeof size !== "number" || size < 0 || !Number.isFinite(size)) {
    res.status(400).json({ error: "size must be a non-negative number" });
    return;
  }

  const objPath = String(objectPath);
  if (!objPath.startsWith("/objects/uploads/")) {
    res.status(400).json({ error: "Invalid objectPath" });
    return;
  }

  try {
    const item = await db.select({ id: itemsTable.id }).from(itemsTable).where(eq(itemsTable.id, itemId));
    if (item.length === 0) {
      res.status(404).json({ error: "Item not found" });
      return;
    }

    const [attachment] = await db.insert(itemAttachmentsTable).values({
      itemId,
      filename: String(filename),
      objectPath: objPath,
      contentType: String(contentType),
      size: Number(size),
    }).returning();

    res.status(201).json(attachment);
  } catch (error) {
    console.error("Error creating attachment:", error);
    res.status(500).json({ error: "Failed to create attachment" });
  }
});

router.delete("/:id/attachments/:attachmentId", async (req, res) => {
  const itemId = Number(req.params.id);
  const attachmentId = Number(req.params.attachmentId);

  if (isNaN(itemId) || isNaN(attachmentId)) {
    res.status(400).json({ error: "Invalid item or attachment ID" });
    return;
  }

  try {
    const deleted = await db
      .delete(itemAttachmentsTable)
      .where(and(
        eq(itemAttachmentsTable.id, attachmentId),
        eq(itemAttachmentsTable.itemId, itemId)
      ))
      .returning();

    if (deleted.length === 0) {
      res.status(404).json({ error: "Attachment not found" });
      return;
    }

    res.status(204).send();
  } catch (error) {
    console.error("Error deleting attachment:", error);
    res.status(500).json({ error: "Failed to delete attachment" });
  }
});

export default router;
