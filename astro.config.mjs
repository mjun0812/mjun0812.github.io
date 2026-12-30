import { defineConfig } from 'astro/config';
import { unified } from "@astrojs/markdown-remark";
import remarkLinkCard from "remark-link-card-plus";
import remarkGithubAlerts from "remark-github-alerts";
import sitemap from "@astrojs/sitemap";
import icon from "astro-icon";
import partytown from "@astrojs/partytown";
import remarkTweetEmbed from "./src/utils/remark-tweet-embed.mjs";
import remarkYouTubeEmbed from "./src/utils/remark-youtube-embed.mjs";
import amazonProducts from "./src/utils/amazon-products.json" with { type: "json" };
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
        remarkTweetEmbed,
        remarkYouTubeEmbed,
        [
          remarkLinkCard,
          {
            cache: false,
            shortenUrl: true,
            thumbnailPosition: "right",
            // Amazonはビルド環境によって商品情報を返さないため、保存した内容を使う
            // Astroのキャッシュは関数の変更を検知しない。データも渡し、変更時に作り直させる
            amazonProducts,
            ogTransformer: (og, url) => ({
              ...og,
              ...amazonProducts[url.pathname.match(/^\/dp\/(\w+)/)?.[1]],
            }),
          },
        ],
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
