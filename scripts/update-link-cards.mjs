// 記事にあるリンクカードとXの投稿のうち、まだ保存していないものの情報を取得して保存する
import { glob, readFile, writeFile } from "node:fs/promises";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import ogs from "open-graph-scraper";
import { getCardUrl } from "../src/utils/remark-link-card.mjs";
import { getTweetId } from "../src/utils/remark-tweet-embed.mjs";
import remarkYouTubeEmbed from "../src/utils/remark-youtube-embed.mjs";

const urls = await collectUrls();
await update(
  "src/utils/link-cards.json",
  urls.filter((url) => !getTweetId(url)),
  fetchCard,
);
await update("src/utils/tweets.json", new Set(urls.map(getTweetId).filter(Boolean)), fetchTweet);

async function collectUrls() {
  const urls = new Set();
  const collect = () => (tree) => {
    for (const node of tree.children) {
      const url = getCardUrl(node);
      if (url) urls.add(url);
    }
  };
  const processor = await createMarkdownProcessor({
    remarkPlugins: [remarkYouTubeEmbed, collect],
  });
  for await (const file of glob("src/content/posts{,_en}/*.md")) {
    await processor.render(await readFile(file, "utf8"));
  }
  return [...urls].sort();
}

async function update(path, keys, fetchEntry) {
  const saved = JSON.parse(await readFile(path, "utf8"));
  const entries = await Promise.all(
    [...keys].map(async (key) => [key, saved[key] ?? (await fetchEntry(key))]),
  );
  await writeFile(path, `${JSON.stringify(Object.fromEntries(entries), null, 2)}\n`);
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

async function fetchTweet(id) {
  const token = ((Number(id) / 1e15) * Math.PI).toString(6 ** 2).replace(/(0+|\.)/g, "");
  const url = `https://cdn.syndication.twimg.com/tweet-result?id=${id}&lang=en&token=${token}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
    },
  });
  if (!res.ok) throw new Error(`Xの投稿 ${id} を取得できません: HTTP ${res.status}`);
  console.log(`取得: Xの投稿 ${id}`);
  return res.json();
}
