import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

export * from "./schema";
export { eq, and, or, desc, sql, count, isNotNull } from "drizzle-orm";
export { schema };

export function createDb(d1: Parameters<typeof drizzle>[0]) {
  return drizzle(d1, { schema });
}

export type Database = ReturnType<typeof createDb>;
