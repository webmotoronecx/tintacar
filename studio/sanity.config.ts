import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { article } from "./schemas/article";

export default defineConfig({
  name: "default",
  title: "Tint a Car articles",
  projectId: "6wopm2jd",
  dataset: "production",
  plugins: [structureTool()],
  schema: { types: [article] },
});
