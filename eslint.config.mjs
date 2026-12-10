// Static checks for the browser modules and Node build scripts. There is no package.json:
// CI runs a pinned ESLint with `npx`, and the site gains no runtime dependency.
// no-undef catches unknown identifiers that `node --check` cannot (a missing helper once
// shipped as a runtime ReferenceError in the 3D module).
const rules = { "no-undef": "error", "no-unused-vars": "error" };

export default [
  {
    files: ["assets/js/**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: {
        window: "readonly",
        document: "readonly",
        navigator: "readonly",
        console: "readonly",
        getComputedStyle: "readonly",
        IntersectionObserver: "readonly",
        MutationObserver: "readonly",
        ResizeObserver: "readonly",
        URLSearchParams: "readonly",
        FormData: "readonly"
      }
    },
    rules
  },
  {
    files: ["scripts/**/*.mjs"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: { console: "readonly", process: "readonly" }
    },
    rules
  }
];
