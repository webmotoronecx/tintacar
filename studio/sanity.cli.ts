import { fileURLToPath } from "node:url";
import { defineCliConfig } from "sanity/cli";

// Let the dev server read the shared category list
const sharedFiles = [fileURLToPath(new URL(".", import.meta.url)), fileURLToPath(new URL("../content/article-categories.ts", import.meta.url))];

export default defineCliConfig({
  api: { projectId: process.env.SANITY_STUDIO_PROJECT_ID, dataset: process.env.SANITY_STUDIO_DATASET || "production" },
  vite: (config) => ({ ...config, server: { ...config.server, fs: { ...config.server?.fs, allow: sharedFiles } } }),
});
