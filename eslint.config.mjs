import js from "@eslint/js";
import hooks from "eslint-plugin-react-hooks";
import ts from "typescript-eslint";

export default ts.config(
  { ignores: ["**/node_modules", "**/dist", "**/.expo", "**/.wrangler", "**/.data", "apps/game/android", "apps/game/ios", "**/*.d.ts", "coverage", "test-results"] },
  js.configs.recommended,
  ts.configs.recommended,
  {
    linterOptions: { reportUnusedDisableDirectives: "error" },
    rules: {
      // Puzzle state is private to each mechanic and arrives in a view as plain JSON; its shape is checked at the edges.
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none", ignoreRestSiblings: true }],
      "@typescript-eslint/no-unused-expressions": ["error", { allowShortCircuit: true, allowTernary: true }],
      "@typescript-eslint/no-non-null-assertion": "off",
      "no-empty": ["error", { allowEmptyCatch: true }],
      eqeqeq: ["error", "smart"],
      "no-console": "off",
    },
  },
  { files: ["apps/game/src/**/*.{ts,tsx}"], plugins: { "react-hooks": hooks }, rules: { "react-hooks/rules-of-hooks": "error", "react-hooks/exhaustive-deps": "warn", "no-console": ["error", { allow: ["warn", "error"] }] } },
  { files: ["packages/engine/src/**/*.ts", "packages/content/src/**/*.ts"], rules: { "no-restricted-properties": ["error", { object: "Math", property: "random", message: "Use the seeded generator, so the same chapter can be replayed." }, { object: "Date", property: "now", message: "Game time comes from the state." }] } },
  { files: ["**/*.{js,mjs,cjs}"], languageOptions: { globals: { process: "readonly", console: "readonly", module: "writable", require: "readonly", __dirname: "readonly", URL: "readonly", setTimeout: "readonly", setInterval: "readonly", Buffer: "readonly", fetch: "readonly", document: "readonly", window: "readonly" } }, rules: { "@typescript-eslint/no-require-imports": "off" } },
);
