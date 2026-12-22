import { definePages } from "./vendor/pages/src/index.ts";

export default definePages({
  source: ".",
  copySource: false,
  out: "site",
  assets: "assets/pages",
  pages: [
    { from: "templates/index.html", route: "/" },
    { from: "templates/about.html", route: "/about/", legacy: ["about.html"] },
    { from: "templates/privacy.html", route: "/privacy/" },
    { from: "templates/readme.html", route: "/readme/", legacy: ["readme.html"] },
    { from: "templates/404.html", route: "/404.html", keepSource: true }
  ],
  copy: [
    { from: "version.json", to: "version.json" },
    { from: "dist", to: "dist" },
    { from: "node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.jsep.mjs", to: "dist/onnx/ort-wasm-simd-threaded.jsep.mjs" },
    { from: "node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.jsep.wasm", to: "dist/onnx/ort-wasm-simd-threaded.jsep.wasm" },
    { from: "styles", to: "styles" },
    { from: "feedback.json", to: "feedback.json" },
    { from: "vendor/countrystatecity/src/countries-browser/data", to: "geography" },
    { from: "vendor/countrystatecity/LICENSE-DATA.md", to: "geography/LICENSE-DATA.md" }
  ],
  css: {
    files: [
      "tokens.css",
      "base.css",
      "type.css",
      "shell.css",
      "nav.css",
      "theme.css",
      "panel.css",
      "field.css",
      "button.css",
      "footer.css",
      "kofi.css",
      "markdown.css",
      "util.css",
      "responsive.css"
    ]
  },
  runtime: {
    base: "/guess-your-country/",
    theme: {
      key: "guess-your-country.theme",
      colours: {
        light: "#f5f6f8",
        dark: "#11131a"
      }
    },
    kofi: { user: "kittycrow", header: "[data-pages-header]", footer: "[data-pages-footer-links]", footerText: "Buy me a coffee?", desktopText: "Buy me a coffee?" },
    version: {
      file: "version.json"
    },
    readme: {
      owner: "kitty-crow",
      repo: "guess-your-country"
    }
  }
});
