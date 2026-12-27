import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { BRAND } from "./shared/brand.ts";

// the test site says so on every page, and asks search engines to stay away
const testSite = (html: string) =>
  process.env.CLOUDFLARE_ENV !== "staging" ? html : html
    .replace("</head>", '<meta name="robots" content="noindex" /></head>')
    .replace("<body>", '<body><p style="background:var(--amber);color:#fff;text-align:center;padding:0.4rem 1rem">Test site. Payments here aren\'t real, and neither are the seals.</p>');

export default defineConfig({
  plugins: [
    react(),
    cloudflare(),
    { name: "brand", transformIndexHtml: (html) => testSite(html.replaceAll("%BRAND%", BRAND)) },
  ],
  // small fonts would be inlined as data: urls, which the CSP in public/_headers blocks
  build: { assetsInlineLimit: 0 },
  server: { port: 5180, strictPort: true },
  preview: { port: 5180, strictPort: true },
});
