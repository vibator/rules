// Markdown formatting and link checks: `npm run docs:check`, `npm run docs:format`.
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkValidateLinks from "remark-validate-links";

export default {
  settings: {
    bullet: "-",
    emphasis: "_",
    strong: "*",
    fence: "`",
    rule: "-",
    listItemIndent: "one",
  },
  plugins: [
    remarkFrontmatter,
    remarkGfm,
    [remarkValidateLinks, { repository: "vibator/rules" }],
  ],
};
