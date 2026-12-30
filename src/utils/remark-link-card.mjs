const HTML_ESCAPE = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => HTML_ESCAPE[c]);

// URLだけの段落を、link-cards.jsonに保存した情報でカードに置き換える
export default function remarkLinkCard({ cards }) {
  return (tree) => {
    tree.children = tree.children.map((node) => {
      const url = getCardUrl(node);
      if (!url) return node;
      if (!cards[url]) {
        throw new Error(
          `リンクカードの情報がありません: ${url}\n\`pnpm link-cards\`を実行し、link-cards.jsonをコミットしてください`,
        );
      }
      return { type: "html", value: renderCard(url, cards[url]) };
    });
  };
}

export function getCardUrl(node) {
  if (node.type !== "paragraph" || node.children.length !== 1) return;

  const [link] = node.children;
  if (link.type !== "link" || link.children[0]?.value !== link.url) return;
  return link.url;
}

function renderCard(url, { title, description, faviconUrl, imageUrl }) {
  const thumbnail = imageUrl
    ? `<div class="link-card__thumbnail">
      <img src="${escapeHtml(imageUrl)}" class="link-card__image" alt="">
    </div>`
    : "";
  const favicon = faviconUrl
    ? `<img src="${escapeHtml(faviconUrl)}" class="link-card__favicon" width="14" height="14" alt="">`
    : "";
  const { href, hostname } = new URL(url);

  return `<div class="link-card__container">
  <a href="${escapeHtml(href)}" target="_blank" rel="noreferrer noopener" class="link-card__card">
    <div class="link-card__main">
      <div class="link-card__content">
        <div class="link-card__title">${escapeHtml(title)}</div>
        <div class="link-card__description">${escapeHtml(description)}</div>
      </div>
      <div class="link-card__meta">
        ${favicon}
        <span class="link-card__url">${hostname}</span>
      </div>
    </div>
    ${thumbnail}
  </a>
</div>`;
}
