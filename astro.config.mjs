import { defineConfig } from 'astro/config';
import { unified } from "@astrojs/markdown-remark";
import remarkGithubAlerts from "remark-github-alerts";
import sitemap from "@astrojs/sitemap";
import icon from "astro-icon";
import partytown from "@astrojs/partytown";
import remarkTweetEmbed from "./src/utils/remark-tweet-embed.mjs";
import remarkYouTubeEmbed from "./src/utils/remark-youtube-embed.mjs";
import remarkLinkCard from "./src/utils/remark-link-card.mjs";
import linkCards from "./src/utils/link-cards.json" with { type: "json" };
import tweets from "./src/utils/tweets.json" with { type: "json" };
import { fileURLToPath } from "node:url";


const mixinPath = fileURLToPath(new URL("./src/styles/_mixin.scss", import.meta.url)).replace(/\\/g, "/");

// https://astro.build/config
export default defineConfig({
  site: "https://mjunya.com",
  vite: {
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: `@use "${mixinPath}" as *;`
        }
      }
    }
  },
  markdown: {
    processor: unified({
      remarkPlugins: [
        // カードの情報を引数で渡すと、変更時にAstroのキャッシュが破棄される
        [remarkTweetEmbed, { tweets }],
        remarkYouTubeEmbed,
        [remarkLinkCard, { cards: linkCards }],
        remarkGithubAlerts,
      ],
    }),
    shikiConfig: {
      themes: {
        dark: 'one-dark-pro',
        light: 'one-light'
      }
    }
  },
  integrations: [
    icon(),
    sitemap(),
    partytown({
      config: {
        forward: ["dataLayer.push", "gtm"],
      }
    }),
  ],
});
