import { fileURLToPath } from "node:url";
import { defineCliConfig } from "sanity/cli";

// Let the dev server read the shared category list
const sharedFiles = [fileURLToPath(new URL(".", import.meta.url)), fileURLToPath(new URL("../content/article-categories.ts", import.meta.url))];

export default defineCliConfig({
  api: { projectId: "6wopm2jd", dataset: "production" },
  studioHost: "tintacar",
  vite: (config) => ({ ...config, server: { ...config.server, fs: { ...config.server?.fs, allow: sharedFiles } } }),
});
