import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Component and hook tests (src/**/*.test.tsx) in a simulated browser.
// The source-level checks in tests/*.test.mjs run under `node --test`.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    restoreMocks: true,
  },
});
