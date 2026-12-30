// 記事のリンクカードのうち、まだ保存していないURLの情報を取得してlink-cards.jsonに書く
import { glob, readFile, writeFile } from "node:fs/promises";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import ogs from "open-graph-scraper";
import { getCardUrl } from "../src/utils/remark-link-card.mjs";
import remarkTweetEmbed from "../src/utils/remark-tweet-embed.mjs";
import remarkYouTubeEmbed from "../src/utils/remark-youtube-embed.mjs";

const CARDS_PATH = "src/utils/link-cards.json";

const saved = JSON.parse(await readFile(CARDS_PATH, "utf8"));
const urls = await collectCardUrls();
const cards = await Promise.all(
  urls.map(async (url) => [url, saved[url] ?? (await fetchCard(url))]),
);
await writeFile(CARDS_PATH, `${JSON.stringify(Object.fromEntries(cards), null, 2)}\n`);

async function collectCardUrls() {
  const urls = new Set();
  const collect = () => (tree) => {
    for (const node of tree.children) {
      const url = getCardUrl(node);
      if (url) urls.add(url);
    }
  };
  const processor = await createMarkdownProcessor({
    remarkPlugins: [remarkTweetEmbed, remarkYouTubeEmbed, collect],
  });
  for await (const file of glob("src/content/posts{,_en}/*.md")) {
    await processor.render(await readFile(file, "utf8"));
  }
  return [...urls].sort();
}

async function fetchCard(url) {
  const { hostname } = new URL(url);
  try {
    const { result } = await ogs({ url, timeout: 10 });
    console.log(`取得: ${url}`);
    return {
      title: result.ogTitle ?? hostname,
      description: result.ogDescription ?? "",
      faviconUrl: result.favicon
        ? new URL(result.favicon, url).href
        : await fetchGoogleFaviconUrl(hostname),
      imageUrl: URL.canParse(result.ogImage?.[0]?.url) ? result.ogImage[0].url : "",
    };
  } catch ({ result }) {
    console.warn(`取得に失敗したため、ホスト名だけのカードにします: ${url} (${result?.error})`);
    return {
      title: hostname,
      description: "",
      faviconUrl: await fetchGoogleFaviconUrl(hostname),
      imageUrl: "",
    };
  }
}

async function fetchGoogleFaviconUrl(hostname) {
  const url = `https://www.google.com/s2/favicons?domain=${hostname}`;
  const res = await fetch(url, { method: "HEAD" });
  return res.ok ? url : "";
}
