/** The tests erase this database, so refuse anything that is not plainly a test one. */
export function testDatabaseUrl(name: "TEST_DATABASE_URL" | "E2E_DATABASE_URL") {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} to an empty PostgreSQL database whose name ends in "_test".`);
  const { pathname, hostname } = new URL(value);
  if (!pathname.endsWith("_test") || !["localhost", "127.0.0.1"].includes(hostname)) {
    throw new Error(`${name} must be a local database whose name ends in "_test".`);
  }
  return value;
}
