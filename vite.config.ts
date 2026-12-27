import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { BRAND } from "./shared/brand.ts";

export default defineConfig({
  plugins: [
    react(),
    cloudflare(),
    { name: "brand", transformIndexHtml: (html) => html.replaceAll("%BRAND%", BRAND) },
  ],
  // small fonts would be inlined as data: urls, which the CSP in public/_headers blocks
  build: { assetsInlineLimit: 0 },
  server: { port: 5180, strictPort: true },
  preview: { port: 5180, strictPort: true },
});
