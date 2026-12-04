import { cp } from "node:fs/promises";
await cp(
  new URL("../public/", import.meta.url),
  new URL("../src/apps/web/public/", import.meta.url),
  { recursive: true },
);
