import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { BRAND } from "./shared/brand.ts";
import { checklist } from "./shared/checklist.ts";

const TEST_SITE = process.env.CLOUDFLARE_ENV === "staging";

// the test site says so on every page, and asks search engines to stay away
const testSite = (html: string) =>
  !TEST_SITE ? html : html
    .replace("</head>", '<meta name="robots" content="noindex" /></head>')
    .replace("<body>", '<body><p style="background:var(--amber);color:#fff;text-align:center;padding:0.4rem 1rem">Test site. Reports made here can\'t be used. The real one is <a href="https://howifoundit.com" style="color:inherit">howifoundit.com</a></p>');

export default defineConfig({
  plugins: [
    react(),
    cloudflare(),
    { name: "brand", transformIndexHtml: (html) => testSite(html.replaceAll("%BRAND%", BRAND).replace("%CHECKLIST%", () => checklist().main)) },
  ],
  define: { __TEST_SITE__: JSON.stringify(TEST_SITE) },
  // small fonts would be inlined as data: urls, which the CSP in public/_headers blocks
  build: { assetsInlineLimit: 0 },
  environments: { client: { build: { rolldownOptions: { input: ["index.html", "move-in-checklist.html"] } } } },
  server: { port: 5180, strictPort: true },
  preview: { port: 5180, strictPort: true },
});
