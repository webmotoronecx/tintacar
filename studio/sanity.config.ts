import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { article } from "./schemas/article";

export default defineConfig({
  name: "default",
  title: "Tint a Car articles",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "",
  dataset: process.env.SANITY_STUDIO_DATASET || "production",
  plugins: [structureTool()],
  schema: { types: [article] },
});
