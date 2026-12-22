import { execSync } from "child_process";
import { testDatabaseUrl } from "./test-database";

/** Build the schema from the real migrations, as a new server would. */
export default function setup() {
  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl("TEST_DATABASE_URL") },
    stdio: "pipe",
  });
}
