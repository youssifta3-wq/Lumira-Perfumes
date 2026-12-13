import path from "node:path";

/** Where admin-uploaded product photos are stored. Point this at a persistent volume in production. */
export const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR)
  : path.join(/* turbopackIgnore: true */ process.cwd(), "data", "uploads");
