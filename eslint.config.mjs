import { defineConfig, globalIgnores } from "eslint/config";
import obsidianmd from "eslint-plugin-obsidianmd";

export default defineConfig([
  globalIgnores(["dist/**", ".lab/**", "main.js"]),
  ...obsidianmd.configs.recommended,
  {
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      "import/no-extraneous-dependencies": [
        "error",
        { packageDir: import.meta.dirname, devDependencies: false },
      ],
    },
  },
]);
