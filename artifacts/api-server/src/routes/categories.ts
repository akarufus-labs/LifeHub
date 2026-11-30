import { Router, type IRouter } from "express";
import { db, categoriesTable, itemsTable, PERSON_CATEGORIES } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

function parsePersonCategories(value: unknown): string[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || !value.every((v) => PERSON_CATEGORIES.includes(v))) {
    throw new Error(`personCategories must be a subset of ${PERSON_CATEGORIES.join(", ")}`);
  }
  return value;
}

router.get("/", async (_req, res) => {
  const categories = await db.select().from(categoriesTable).orderBy(categoriesTable.id);
  res.json(categories);
});

router.post("/", async (req, res) => {
  const { name, icon, personCategories } = req.body;
  if (!name) {
    res.status(400).json({ error: "name is required" });
    return;
  }
  let parsedPersonCategories: string[] | undefined;
  try {
    parsedPersonCategories = parsePersonCategories(personCategories);
  } catch (e) {
    res.status(400).json({ error: (e as Error).message });
    return;
  }
  const [category] = await db.insert(categoriesTable).values({
    name: String(name),
    icon: icon ? String(icon) : "📋",
    personCategories: parsedPersonCategories ?? [],
  }).returning();
  res.status(201).json(category);
});

router.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { name, icon, personCategories } = req.body;

  let parsedPersonCategories: string[] | undefined;
  try {
    parsedPersonCategories = parsePersonCategories(personCategories);
  } catch (e) {
    res.status(400).json({ error: (e as Error).message });
    return;
  }

  const updateData: Partial<{ name: string; icon: string; personCategories: string[] }> = {};
  if (name !== undefined) updateData.name = name;
  if (icon !== undefined) updateData.icon = icon;
  if (parsedPersonCategories !== undefined) updateData.personCategories = parsedPersonCategories;

  const updated = await db.update(categoriesTable).set(updateData).where(eq(categoriesTable.id, id)).returning();
  if (updated.length === 0) {
    res.status(404).json({ error: "Category not found" });
    return;
  }
  res.json(updated[0]);
});

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);

  // Reassign items in this category to "Sonstiges" (last category) or just block
  const itemsInCategory = await db.select().from(itemsTable).where(eq(itemsTable.categoryId, id));
  if (itemsInCategory.length > 0) {
    res.status(409).json({ error: `Diese Kategorie enthält noch ${itemsInCategory.length} Aufgabe(n) und kann nicht gelöscht werden.` });
    return;
  }

  const deleted = await db.delete(categoriesTable).where(eq(categoriesTable.id, id)).returning();
  if (deleted.length === 0) {
    res.status(404).json({ error: "Category not found" });
    return;
  }
  res.status(204).send();
});

export default router;
