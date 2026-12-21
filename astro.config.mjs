import { defineConfig, fontProviders } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

/** Strip comments, indentation, and redundant whitespace from GLSL template strings at build time. */
function minifyGlslShaders() {
  return {
    name: "minify-glsl-shaders",
    transform(code, id) {
      if (!id.replaceAll("\\", "/").endsWith("background-effect/shaders.ts")) {
        return null;
      }
      const transformed = code.replace(
        /`#version 300 es[\s\S]*?`/g,
        (block) => {
          const body = block.slice(1, -1);
          const lines = body
            .split(/\r?\n/)
            .map((line) =>
              line
                .replace(/\/\/.*$/, "")
                .trim()
                .replace(/[ \t]+/g, " ")
                .replace(/ ?([,;{}()=*/<>|&?:]+) ?/g, "$1")
                .replace(/ ?(\+=|-=|\*=|\/=|==|!=|<=|>=|\|\||&&) ?/g, "$1"),
            )
            .filter(Boolean);
          const [header, ...rest] = lines;
          const bodyJoined = rest
            .join(" ")
            .replace(/([;{}]) /g, "$1")
            .replace(/ ([;{}])/g, "$1");
          return `\`${header}\n${bodyJoined}\``;
        },
      );
      return { code: transformed, map: null };
    },
  };
}

export default defineConfig({
  output: "static",
  outDir: "./out",
  build: {
    format: "file",
    inlineStylesheets: "always",
  },
  integrations: [react()],
  fonts: [
    {
      provider: fontProviders.local(),
      name: "Source Sans 3",
      cssVariable: "--font-source-sans",
      fallbacks: ["ui-sans-serif", "system-ui", "sans-serif"],
      options: {
        variants: [
          {
            src: [
              "@fontsource-variable/source-sans-3/files/source-sans-3-latin-wght-normal.woff2",
            ],
            weight: "200 900",
            style: "normal",
            display: "swap",
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: "Lora",
      cssVariable: "--font-lora",
      fallbacks: ["Georgia", "serif"],
      options: {
        variants: [
          {
            src: [
              "@fontsource-variable/lora/files/lora-latin-wght-normal.woff2",
            ],
            weight: "400 700",
            style: "normal",
            display: "swap",
          },
        ],
      },
    },
  ],
  vite: {
    plugins: [tailwindcss(), minifyGlslShaders()],
  },
});
