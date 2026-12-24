import path from "path";
import { defineConfig } from "vitest/config";

const resolve = { alias: { "@": path.resolve(import.meta.dirname, "src") } };

export default defineConfig({
  test: {
    projects: [
      { resolve, oxc: { jsx: { runtime: "automatic" } }, test: { name: "unit", environment: "node", include: ["tests/*.test.ts"] } },
      {
        // Needs TEST_DATABASE_URL. Files share one database, so they run one at a time.
        resolve,
        oxc: { jsx: { runtime: "automatic" } },
        test: {
          name: "db",
          environment: "node",
          include: ["tests/db/*.test.ts"],
          globalSetup: "tests/db/global-setup.ts",
          setupFiles: "tests/db/setup.ts",
          fileParallelism: false,
        },
      },
    ],
  },
});
