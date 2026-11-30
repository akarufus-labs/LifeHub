import { Readable } from "stream";
import { randomUUID } from "crypto";
import fs from "fs";
import fsPromises from "fs/promises";
import path from "path";

const LOCAL_STORAGE_ROOT =
  process.env.LOCAL_OBJECT_STORAGE_DIR || path.join(process.cwd(), ".local-object-storage");

export type ObjectRef = { filePath: string };

export class ObjectNotFoundError extends Error {
  constructor() {
    super("Object not found");
    this.name = "ObjectNotFoundError";
    Object.setPrototypeOf(this, ObjectNotFoundError.prototype);
  }
}

export class ObjectStorageService {
  constructor() {}

  async downloadObject(ref: ObjectRef, cacheTtlSec: number = 3600): Promise<Response> {
    const meta = await readLocalMeta(ref.filePath);
    const stat = await fsPromises.stat(ref.filePath);
    const nodeStream = fs.createReadStream(ref.filePath);
    const webStream = Readable.toWeb(nodeStream) as ReadableStream;

    return new Response(webStream, {
      headers: {
        "Content-Type": meta?.contentType || "application/octet-stream",
        "Cache-Control": `private, max-age=${cacheTtlSec}`,
        "Content-Length": String(meta?.size ?? stat.size),
      },
    });
  }

  async getObjectEntityUploadURL(): Promise<string> {
    const objectId = randomUUID();
    return `/api/storage/local-upload/${objectId}`;
  }

  /** Persists raw bytes for an upload URL created by getObjectEntityUploadURL(). */
  async saveLocalUpload(objectId: string, data: Buffer, contentType: string): Promise<void> {
    const filePath = path.join(LOCAL_STORAGE_ROOT, "objects", "uploads", objectId);
    await fsPromises.mkdir(path.dirname(filePath), { recursive: true });
    await fsPromises.writeFile(filePath, data);
    await fsPromises.writeFile(
      `${filePath}.meta.json`,
      JSON.stringify({ contentType, size: data.length })
    );
  }

  async getObjectEntityFile(objectPath: string): Promise<ObjectRef> {
    if (!objectPath.startsWith("/objects/")) {
      throw new ObjectNotFoundError();
    }

    const filePath = path.join(LOCAL_STORAGE_ROOT, objectPath);
    if (!fs.existsSync(filePath)) {
      throw new ObjectNotFoundError();
    }
    return { filePath };
  }

  normalizeObjectEntityPath(rawPath: string): string {
    const localUploadPrefix = "/api/storage/local-upload/";
    if (rawPath.startsWith(localUploadPrefix)) {
      const objectId = rawPath.slice(localUploadPrefix.length);
      return `/objects/uploads/${objectId}`;
    }

    return rawPath;
  }
}

async function readLocalMeta(
  filePath: string
): Promise<{ contentType?: string; size?: number } | null> {
  try {
    const raw = await fsPromises.readFile(`${filePath}.meta.json`, "utf-8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
