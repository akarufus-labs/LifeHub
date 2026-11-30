import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import personsRouter from "./persons";
import categoriesRouter from "./categories";
import itemsRouter from "./items";
import suggestionsRouter from "./suggestions";
import storageRouter from "./storage";
import attachmentsRouter from "./attachments";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);

router.use(requireAuth);

router.use("/persons", personsRouter);
router.use("/categories", categoriesRouter);
router.use("/items", itemsRouter);
router.use("/suggestions", suggestionsRouter);
router.use(storageRouter);
router.use("/items", attachmentsRouter);

export default router;
