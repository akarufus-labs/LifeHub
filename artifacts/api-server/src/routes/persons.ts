import { Router, type IRouter } from "express";
import { db, personsTable, itemsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const VALID_CATEGORIES = ["person", "media", "house", "vehicle"] as const;
const VALID_ROLES = ["mother", "father", "family"] as const;

const router: IRouter = Router();

router.get("/", async (_req, res) => {
  const persons = await db.select().from(personsTable).orderBy(personsTable.id);
  res.json(persons);
});

router.post("/", async (req, res) => {
  const { name, role, color, category } = req.body;

  if (!name || typeof name !== "string" || !name.trim()) {
    res.status(400).json({ error: "name is required" });
    return;
  }

  if (role !== undefined && !VALID_ROLES.includes(role)) {
    res.status(400).json({ error: `role must be one of: ${VALID_ROLES.join(", ")}` });
    return;
  }

  if (category !== undefined && !VALID_CATEGORIES.includes(category)) {
    res.status(400).json({ error: `category must be one of: ${VALID_CATEGORIES.join(", ")}` });
    return;
  }

  const [person] = await db
    .insert(personsTable)
    .values({
      name: name.trim(),
      role: role ?? "family",
      color: color ?? "#6B7280",
      category: category ?? "person",
    })
    .returning();
  res.status(201).json(person);
});

router.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { name, role, color, category } = req.body;

  if (role !== undefined && !VALID_ROLES.includes(role)) {
    res.status(400).json({ error: `role must be one of: ${VALID_ROLES.join(", ")}` });
    return;
  }

  if (category !== undefined && !VALID_CATEGORIES.includes(category)) {
    res.status(400).json({ error: `category must be one of: ${VALID_CATEGORIES.join(", ")}` });
    return;
  }

  const updates: Record<string, unknown> = {};
  if (name !== undefined) updates.name = typeof name === "string" ? name.trim() : name;
  if (role !== undefined) updates.role = role;
  if (color !== undefined) updates.color = color;
  if (category !== undefined) updates.category = category;

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }

  const [updated] = await db
    .update(personsTable)
    .set(updates)
    .where(eq(personsTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Person not found" });
    return;
  }
  res.json(updated);
});

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);

  const existing = await db.select({ id: personsTable.id }).from(personsTable).where(eq(personsTable.id, id));
  if (!existing.length) {
    res.status(404).json({ error: "Person not found" });
    return;
  }

  await db.delete(itemsTable).where(eq(itemsTable.personId, id));
  await db.delete(personsTable).where(eq(personsTable.id, id));

  res.status(204).send();
});

export default router;
