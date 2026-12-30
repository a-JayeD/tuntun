import type { TestProject } from "vitest/node";
import { startStack } from "./stack";
declare module "vitest" { export interface ProvidedContext { base: string; databaseUrl: string } }
export default async function setup(project: TestProject) {
  // A different slot lets suites run side by side.
  const slot = Number(process.env.SLOT ?? 0);
  const s = await startStack({ port: 8901 + slot, pg: 5601 + slot });
  project.provide("base", s.base);
  project.provide("databaseUrl", s.databaseUrl);
  return () => s.stop();
}
