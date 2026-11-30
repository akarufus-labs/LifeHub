import express, { type Express } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import router from "./routes";
import { getOrCreateSessionSecret } from "./lib/sessionSecret";

export async function createApp(): Promise<Express> {
  const app: Express = express();
  const sessionSecret = await getOrCreateSessionSecret();

  app.use(cors());
  app.use(cookieParser(sessionSecret));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.use("/api", router);

  return app;
}
