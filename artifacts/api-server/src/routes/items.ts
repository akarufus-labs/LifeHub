import { Router, type IRouter } from "express";
import { db, itemsTable, personsTable, categoriesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

router.get("/", async (req, res) => {
  const { personId, categoryId } = req.query;

  const conditions = [];
  if (personId) conditions.push(eq(itemsTable.personId, Number(personId)));
  if (categoryId) conditions.push(eq(itemsTable.categoryId, Number(categoryId)));

  const rows = await db
    .select({
      id: itemsTable.id,
      personId: itemsTable.personId,
      categoryId: itemsTable.categoryId,
      title: itemsTable.title,
      notes: itemsTable.notes,
      status: itemsTable.status,
      referenceNumber: itemsTable.referenceNumber,
      contactName: itemsTable.contactName,
      contactPhone: itemsTable.contactPhone,
      dueDate: itemsTable.dueDate,
      createdAt: itemsTable.createdAt,
      updatedAt: itemsTable.updatedAt,
      categoryName: categoriesTable.name,
      categoryIcon: categoriesTable.icon,
      personName: personsTable.name,
      personRole: personsTable.role,
    })
    .from(itemsTable)
    .innerJoin(categoriesTable, eq(itemsTable.categoryId, categoriesTable.id))
    .innerJoin(personsTable, eq(itemsTable.personId, personsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(itemsTable.createdAt);

  res.json(rows);
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const rows = await db
    .select({
      id: itemsTable.id,
      personId: itemsTable.personId,
      categoryId: itemsTable.categoryId,
      title: itemsTable.title,
      notes: itemsTable.notes,
      status: itemsTable.status,
      referenceNumber: itemsTable.referenceNumber,
      contactName: itemsTable.contactName,
      contactPhone: itemsTable.contactPhone,
      dueDate: itemsTable.dueDate,
      createdAt: itemsTable.createdAt,
      updatedAt: itemsTable.updatedAt,
      categoryName: categoriesTable.name,
      categoryIcon: categoriesTable.icon,
      personName: personsTable.name,
      personRole: personsTable.role,
    })
    .from(itemsTable)
    .innerJoin(categoriesTable, eq(itemsTable.categoryId, categoriesTable.id))
    .innerJoin(personsTable, eq(itemsTable.personId, personsTable.id))
    .where(eq(itemsTable.id, id));

  if (rows.length === 0) {
    res.status(404).json({ error: "Item not found" });
    return;
  }
  res.json(rows[0]);
});

router.post("/", async (req, res) => {
  const { personId, categoryId, title, notes, status, referenceNumber, contactName, contactPhone, dueDate } = req.body;

  if (!personId || !categoryId || !title) {
    res.status(400).json({ error: "personId, categoryId, and title are required" });
    return;
  }

  const [item] = await db.insert(itemsTable).values({
    personId: Number(personId),
    categoryId: Number(categoryId),
    title: String(title),
    notes: notes ?? null,
    status: status ?? "todo",
    referenceNumber: referenceNumber ?? null,
    contactName: contactName ?? null,
    contactPhone: contactPhone ?? null,
    dueDate: dueDate ?? null,
  }).returning();

  const rows = await db
    .select({
      id: itemsTable.id,
      personId: itemsTable.personId,
      categoryId: itemsTable.categoryId,
      title: itemsTable.title,
      notes: itemsTable.notes,
      status: itemsTable.status,
      referenceNumber: itemsTable.referenceNumber,
      contactName: itemsTable.contactName,
      contactPhone: itemsTable.contactPhone,
      dueDate: itemsTable.dueDate,
      createdAt: itemsTable.createdAt,
      updatedAt: itemsTable.updatedAt,
      categoryName: categoriesTable.name,
      categoryIcon: categoriesTable.icon,
      personName: personsTable.name,
      personRole: personsTable.role,
    })
    .from(itemsTable)
    .innerJoin(categoriesTable, eq(itemsTable.categoryId, categoriesTable.id))
    .innerJoin(personsTable, eq(itemsTable.personId, personsTable.id))
    .where(eq(itemsTable.id, item.id));

  res.status(201).json(rows[0]);
});

router.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { title, notes, status, referenceNumber, contactName, contactPhone, dueDate, categoryId } = req.body;

  const updateData: Partial<typeof itemsTable.$inferInsert> & { updatedAt?: Date } = {
    updatedAt: new Date(),
  };

  if (title !== undefined) updateData.title = title;
  if (notes !== undefined) updateData.notes = notes;
  if (status !== undefined) updateData.status = status;
  if (referenceNumber !== undefined) updateData.referenceNumber = referenceNumber;
  if (contactName !== undefined) updateData.contactName = contactName;
  if (contactPhone !== undefined) updateData.contactPhone = contactPhone;
  if (dueDate !== undefined) updateData.dueDate = dueDate;
  if (categoryId !== undefined) updateData.categoryId = categoryId;

  const updated = await db.update(itemsTable).set(updateData).where(eq(itemsTable.id, id)).returning();

  if (updated.length === 0) {
    res.status(404).json({ error: "Item not found" });
    return;
  }

  const rows = await db
    .select({
      id: itemsTable.id,
      personId: itemsTable.personId,
      categoryId: itemsTable.categoryId,
      title: itemsTable.title,
      notes: itemsTable.notes,
      status: itemsTable.status,
      referenceNumber: itemsTable.referenceNumber,
      contactName: itemsTable.contactName,
      contactPhone: itemsTable.contactPhone,
      dueDate: itemsTable.dueDate,
      createdAt: itemsTable.createdAt,
      updatedAt: itemsTable.updatedAt,
      categoryName: categoriesTable.name,
      categoryIcon: categoriesTable.icon,
      personName: personsTable.name,
      personRole: personsTable.role,
    })
    .from(itemsTable)
    .innerJoin(categoriesTable, eq(itemsTable.categoryId, categoriesTable.id))
    .innerJoin(personsTable, eq(itemsTable.personId, personsTable.id))
    .where(eq(itemsTable.id, id));

  res.json(rows[0]);
});

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const deleted = await db.delete(itemsTable).where(eq(itemsTable.id, id)).returning();

  if (deleted.length === 0) {
    res.status(404).json({ error: "Item not found" });
    return;
  }

  res.status(204).send();
});

export default router;
