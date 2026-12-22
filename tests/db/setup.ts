import { beforeEach, vi } from "vitest";
import { testDatabaseUrl } from "./test-database";

process.env.DATABASE_URL = testDatabaseUrl("TEST_DATABASE_URL");
process.env.NEXTAUTH_SECRET = "test-only-secret";
process.env.CRON_SECRET = "test-only-cron-secret";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/search/sync", () => ({
  syncArtist: vi.fn(), syncPainting: vi.fn(), syncArticle: vi.fn(), reindexAll: vi.fn(),
  removeArtist: vi.fn(), removePainting: vi.fn(), removeArticle: vi.fn(),
}));

beforeEach(async () => {
  const { resetDatabase, signOut } = await import("./helpers");
  await resetDatabase();
  signOut();
});
