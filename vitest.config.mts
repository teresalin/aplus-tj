import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // `server-only` throws unless bundled for React Server Components; tests run in plain Node.
      "server-only": fileURLToPath(
        new URL("./src/test/server-only-stub.ts", import.meta.url),
      ),
    },
  },
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    // Node can't load these packages' extensionless imports by itself.
    server: { deps: { inline: [/@mui/, /[\\/]next[\\/]/] } },
    environment: "node",
    // Claude Code keeps other branches' worktrees there.
    exclude: [...configDefaults.exclude, ".claude/**"],
    // A positive UTC offset (the school's timezone) is where date-only values
    // are most likely to shift to the previous day, so tests run there.
    env: { TZ: "Asia/Taipei", SCHOOL_TIMEZONE: "Asia/Taipei" },
  },
});
