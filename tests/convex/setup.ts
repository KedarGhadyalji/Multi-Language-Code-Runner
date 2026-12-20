/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import schema from "../../convex/schema";

// Every Convex function module plus _generated (convex-test needs it to find the root).
// auth.config.ts is deploy-time config that throws without env, so it is excluded.
const modules = import.meta.glob([
  "../../convex/**/*.{ts,js}",
  "!../../convex/**/*.d.ts",
  "!../../convex/auth.config.ts",
]);

export const newTest = () => convexTest(schema, modules);

export const SECRET = "test-server-secret-0123456789";
