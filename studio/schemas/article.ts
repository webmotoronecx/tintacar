import { defineArrayMember, defineField, defineType } from "sanity";
import { articleCategoryNames } from "../../content/article-categories";

// Same rule as the site's URLs (lib/sanity-articles.ts); an article with any other slug is not shown.
const SLUG = /^[a-z0-9-]+$/;
const slugify = (input: string) =>
  input.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 96);

const altText = defineField({
  name: "alt",
  title: "Alt text",
  type: "string",
  description: "Describe the picture for people who can't see it.",
  validation: (rule) => rule.required(),
});

export const article = defineType({
  name: "article",
  title: "Article",
  type: "document",
  fields: [
    defineField({ name: "title", title: "Title", type: "string", validation: (rule) => rule.required() }),
    defineField({
      name: "slug",
      title: "Web address",
      type: "slug",
      description: "The end of the page address: /articles/<this>/. Using the address of an existing article replaces it.",
      options: { source: "title", slugify },
      validation: (rule) =>
        rule.required().custom((value) =>
          !value?.current || SLUG.test(value.current) ? true : "Use only lower-case letters, numbers and dashes",
        ),
    }),
    defineField({
      name: "date",
      title: "Published date",
      type: "datetime",
      initialValue: () => new Date().toISOString(),
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "group",
      title: "Shown under",
      type: "string",
      options: { list: [{ title: "Car", value: "car" }, { title: "Home", value: "home" }], layout: "radio", direction: "horizontal" },
      initialValue: "car",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "categories",
      title: "Categories",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
      options: { list: Object.entries(articleCategoryNames).map(([value, title]) => ({ title, value })) },
    }),
    defineField({
      name: "excerpt",
      title: "Summary",
      type: "text",
      rows: 3,
      description: "Shown on the articles list and in search results.",
    }),
    defineField({ name: "featuredImage", title: "Featured image", type: "image", fields: [altText] }),
    defineField({
      name: "body",
      title: "Article",
      type: "array",
      of: [
        defineArrayMember({
          type: "block",
          styles: [
            { title: "Normal", value: "normal" },
            { title: "Heading 2", value: "h2" },
            { title: "Heading 3", value: "h3" },
            { title: "Heading 4", value: "h4" },
            { title: "Quote", value: "blockquote" },
          ],
          lists: [
            { title: "Bullets", value: "bullet" },
            { title: "Numbers", value: "number" },
          ],
          marks: {
            decorators: [
              { title: "Bold", value: "strong" },
              { title: "Italic", value: "em" },
            ],
            annotations: [
              defineArrayMember({
                name: "link",
                title: "Link",
                type: "object",
                fields: [
                  defineField({
                    name: "href",
                    title: "Address",
                    type: "url",
                    description: "A full address (https://…) or a page on this site (/contact/).",
                    validation: (rule) =>
                      rule.required().uri({ allowRelative: true, scheme: ["http", "https", "mailto", "tel"] }),
                  }),
                ],
              }),
            ],
          },
        }),
        defineArrayMember({ type: "image", fields: [altText] }),
      ],
    }),
    defineField({
      name: "seoTitle",
      title: "Search engine title",
      type: "string",
      description: "Leave empty to use the title.",
      validation: (rule) => rule.max(70).warning("Search engines cut titles longer than about 60 characters."),
    }),
    defineField({
      name: "metaDescription",
      title: "Search engine description",
      type: "text",
      rows: 3,
      description: "Leave empty to use the summary.",
      validation: (rule) => rule.max(160).warning("Search engines cut descriptions longer than about 155 characters."),
    }),
  ],
  orderings: [{ title: "Newest first", name: "dateDesc", by: [{ field: "date", direction: "desc" }] }],
  preview: { select: { title: "title", subtitle: "slug.current", media: "featuredImage" } },
});
