const YOUTUBE_URL_RE =
  /^https:\/\/(?:youtu\.be\/|(?:www\.)?youtube\.com\/watch\?v=)([\w-]{11})/;

// URLだけの段落をプレーヤーに置き換える。文中のリンクや名前を付けたリンクは変えない
export default function remarkYouTubeEmbed() {
  return (tree) => {
    tree.children = tree.children.map((node) => {
      if (node.type !== "paragraph" || node.children.length !== 1) return node;

      const [link] = node.children;
      if (link.type !== "link" || link.children[0]?.value !== link.url) return node;

      const videoId = link.url.match(YOUTUBE_URL_RE)?.[1];
      if (!videoId) return node;

      return {
        type: "html",
        // refererを送らないと、YouTubeが再生を拒否する
        value: `<iframe class="youtube-embed" src="https://www.youtube-nocookie.com/embed/${videoId}" title="YouTube video player" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; web-share" allowfullscreen></iframe>`,
      };
    });
  };
}
