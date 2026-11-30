import { Router, type IRouter } from "express";
import { db, suggestionsTable, categoriesTable, personsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/", async (req, res) => {
  const suggestions = await db
    .select({
      id: suggestionsTable.id,
      categoryId: suggestionsTable.categoryId,
      categoryName: categoriesTable.name,
      categoryIcon: categoriesTable.icon,
      categoryPersonCategories: categoriesTable.personCategories,
      title: suggestionsTable.title,
      description: suggestionsTable.description,
    })
    .from(suggestionsTable)
    .innerJoin(categoriesTable, eq(suggestionsTable.categoryId, categoriesTable.id))
    .orderBy(suggestionsTable.id);

  const personId = Number(req.query.personId);
  let personType: string | undefined;
  if (!Number.isNaN(personId)) {
    const [person] = await db.select().from(personsTable).where(eq(personsTable.id, personId));
    if (!person) {
      res.status(404).json({ error: "Person not found" });
      return;
    }
    personType = person.category;
  }

  const filtered = suggestions
    .filter((s) => !personType || s.categoryPersonCategories.length === 0 || s.categoryPersonCategories.includes(personType))
    .map(({ categoryPersonCategories: _categoryPersonCategories, ...rest }) => rest);

  res.json(filtered);
});

router.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid suggestion ID" });
    return;
  }

  const { title, description } = req.body;
  if (!title || typeof title !== "string" || !title.trim()) {
    res.status(400).json({ error: "Title is required" });
    return;
  }
  if (typeof description !== "string") {
    res.status(400).json({ error: "Description is required" });
    return;
  }

  const existing = await db.select().from(suggestionsTable).where(eq(suggestionsTable.id, id));
  if (existing.length === 0) {
    res.status(404).json({ error: "Suggestion not found" });
    return;
  }

  const updated = await db
    .update(suggestionsTable)
    .set({
      title: title.trim(),
      description: description.trim(),
    })
    .where(eq(suggestionsTable.id, id))
    .returning();

  const result = await db
    .select({
      id: suggestionsTable.id,
      categoryId: suggestionsTable.categoryId,
      categoryName: categoriesTable.name,
      categoryIcon: categoriesTable.icon,
      title: suggestionsTable.title,
      description: suggestionsTable.description,
    })
    .from(suggestionsTable)
    .innerJoin(categoriesTable, eq(suggestionsTable.categoryId, categoriesTable.id))
    .where(eq(suggestionsTable.id, id));

  res.json(result[0]);
});

router.post("/", async (req, res) => {
  const { categoryId, title, description } = req.body;
  if (!categoryId || typeof categoryId !== "number") {
    res.status(400).json({ error: "categoryId is required" });
    return;
  }
  if (!title || typeof title !== "string" || !title.trim()) {
    res.status(400).json({ error: "Title is required" });
    return;
  }

  const category = await db.select().from(categoriesTable).where(eq(categoriesTable.id, categoryId));
  if (category.length === 0) {
    res.status(404).json({ error: "Category not found" });
    return;
  }

  const inserted = await db
    .insert(suggestionsTable)
    .values({
      categoryId,
      title: title.trim(),
      description: typeof description === "string" ? description.trim() : "",
    })
    .returning();

  const result = await db
    .select({
      id: suggestionsTable.id,
      categoryId: suggestionsTable.categoryId,
      categoryName: categoriesTable.name,
      categoryIcon: categoriesTable.icon,
      title: suggestionsTable.title,
      description: suggestionsTable.description,
    })
    .from(suggestionsTable)
    .innerJoin(categoriesTable, eq(suggestionsTable.categoryId, categoriesTable.id))
    .where(eq(suggestionsTable.id, inserted[0].id));

  res.status(201).json(result[0]);
});

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid suggestion ID" });
    return;
  }

  const existing = await db.select().from(suggestionsTable).where(eq(suggestionsTable.id, id));
  if (existing.length === 0) {
    res.status(404).json({ error: "Suggestion not found" });
    return;
  }

  await db.delete(suggestionsTable).where(eq(suggestionsTable.id, id));
  res.status(204).send();
});

export default router;
