const RAW_SOURCES = [
  {
    id: "gallery-part-1",
    label: "Gallery Part 1",
    repo: "freestylefly/awesome-gpt-image-2",
    rawUrl:
      "https://raw.githubusercontent.com/freestylefly/awesome-gpt-image-2/main/docs/gallery-part-1.md",
    githubUrl:
      "https://github.com/freestylefly/awesome-gpt-image-2/blob/main/docs/gallery-part-1.md",
  },
  {
    id: "gallery-part-2",
    label: "Gallery Part 2",
    repo: "freestylefly/awesome-gpt-image-2",
    rawUrl:
      "https://raw.githubusercontent.com/freestylefly/awesome-gpt-image-2/main/docs/gallery-part-2.md",
    githubUrl:
      "https://github.com/freestylefly/awesome-gpt-image-2/blob/main/docs/gallery-part-2.md",
  },
  {
    id: "zerolu-awesome-gpt-image",
    label: "ZeroLu README",
    repo: "ZeroLu/awesome-gpt-image",
    rawUrl:
      "https://raw.githubusercontent.com/ZeroLu/awesome-gpt-image/main/README.zh-CN.md",
    githubUrl:
      "https://github.com/ZeroLu/awesome-gpt-image/blob/main/README.zh-CN.md",
  },
];

const CACHE_KEY = "visual-ai-prompt-gallery-v2";
const CACHE_MAX_AGE = 1000 * 60 * 60 * 8;

const CATEGORY_ORDER = [
  "全部",
  "摄影写实",
  "UI / App / 网页界面",
  "海报与平面设计",
  "电商商品图",
  "品牌 Logo / VI",
  "角色与人物",
  "插画与艺术风格",
  "游戏 / 娱乐截图",
  "信息图 / 教育图解",
  "图像编辑 / 风格迁移",
  "建筑 / 空间 / 室内",
  "社交媒体截图",
  "其他",
];

const CATEGORY_RULES = [
  ["摄影写实", ["摄影", "照片", "写实", "photo", "camera", "镜头", "街拍", "人像", "纪实"]],
  [
    "UI / App / 网页界面",
    ["ui", "app", "网页", "网站", "界面", "dashboard", "website", "landing page", "移动端", "组件"],
  ],
  ["海报与平面设计", ["海报", "poster", "排版", "typography", "banner", "封面", "字体", "广告", "招贴"]],
  ["电商商品图", ["电商", "商品", "产品", "product", "包装", "主图", "商业摄影", "sku", "卖点"]],
  ["品牌 Logo / VI", ["logo", "品牌", "vi", "brand", "标志", "视觉识别", "名片", "identity"]],
  ["角色与人物", ["角色", "人物", "character", "avatar", "女孩", "男孩", "ip", "肖像", "表情"]],
  ["插画与艺术风格", ["插画", "illustration", "艺术", "漫画", "水彩", "油画", "像素", "国风", "风格"]],
  ["游戏 / 娱乐截图", ["游戏", "game", "截图", "hud", "卡牌", "电竞", "电影", "动漫", "娱乐"]],
  ["信息图 / 教育图解", ["信息图", "infographic", "图解", "diagram", "教育", "教程", "科普", "流程"]],
  ["图像编辑 / 风格迁移", ["编辑", "修改", "替换", "去除", "背景", "参考图", "风格迁移", "重绘", "局部"]],
  ["建筑 / 空间 / 室内", ["建筑", "室内", "空间", "interior", "architecture", "家居", "房间", "客厅"]],
  ["社交媒体截图", ["社交", "social", "小红书", "微博", "朋友圈", "twitter", "instagram", "聊天", "推文"]],
];

const state = {
  cases: [],
  filtered: [],
  selectedCategory: "全部",
  selectedSource: "全部来源",
  search: "",
  sort: "source",
  stats: {
    extracted: 0,
    deduped: 0,
    sources: RAW_SOURCES.length,
    updatedAt: null,
  },
};

const els = {
  syncState: document.querySelector("#syncState"),
  refreshButton: document.querySelector("#refreshButton"),
  totalCount: document.querySelector("#totalCount"),
  dedupedCount: document.querySelector("#dedupedCount"),
  sourceCount: document.querySelector("#sourceCount"),
  updatedAt: document.querySelector("#updatedAt"),
  categoryNav: document.querySelector("#categoryNav"),
  searchInput: document.querySelector("#searchInput"),
  sourceSelect: document.querySelector("#sourceSelect"),
  sortSelect: document.querySelector("#sortSelect"),
  clearButton: document.querySelector("#clearButton"),
  resultCount: document.querySelector("#resultCount"),
  activeFilterText: document.querySelector("#activeFilterText"),
  loadingCard: document.querySelector("#loadingCard"),
  emptyCard: document.querySelector("#emptyCard"),
  caseGrid: document.querySelector("#caseGrid"),
  cardTemplate: document.querySelector("#caseCardTemplate"),
  dialog: document.querySelector("#caseDialog"),
  dialogContent: document.querySelector("#dialogContent"),
  dialogClose: document.querySelector("#dialogClose"),
  backTopButton: document.querySelector("#backTopButton"),
};

document.addEventListener("DOMContentLoaded", () => {
  bindEvents();
  bootstrap();
});

function bindEvents() {
  els.refreshButton.addEventListener("click", () => bootstrap({ force: true }));
  els.searchInput.addEventListener("input", (event) => {
    state.search = event.target.value.trim();
    applyFilters();
  });
  els.sourceSelect.addEventListener("change", (event) => {
    state.selectedSource = event.target.value;
    applyFilters();
  });
  els.sortSelect.addEventListener("change", (event) => {
    state.sort = event.target.value;
    applyFilters();
  });
  els.clearButton.addEventListener("click", () => {
    state.selectedCategory = "全部";
    state.selectedSource = "全部来源";
    state.search = "";
    state.sort = "source";
    els.searchInput.value = "";
    els.sourceSelect.value = "全部来源";
    els.sortSelect.value = "source";
    applyFilters();
  });
  els.dialogClose.addEventListener("click", () => els.dialog.close());
  els.dialog.addEventListener("click", (event) => {
    if (event.target === els.dialog) els.dialog.close();
  });
  els.backTopButton.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  window.addEventListener("scroll", () => {
    els.backTopButton.classList.toggle("visible", window.scrollY > 620);
  });
}

async function bootstrap({ force = false } = {}) {
  const cached = readCache();
  const canUseCache = cached && !force && Date.now() - cached.savedAt < CACHE_MAX_AGE;

  setLoading(true);
  if (canUseCache) {
    usePayload(cached.payload);
    setSync("已显示缓存，后台同步最新内容");
    fetchLatest({ fallback: cached.payload, silent: true });
    return;
  }

  await fetchLatest({ fallback: cached?.payload });
}

async function fetchLatest({ fallback, silent = false } = {}) {
  try {
    if (!silent) setSync("正在读取 GitHub Raw Markdown...");

    const docs = await Promise.all(
      RAW_SOURCES.map(async (source) => {
        const response = await fetch(source.rawUrl, { cache: "no-store" });
        if (!response.ok) throw new Error(`${source.label} 读取失败：${response.status}`);
        return {
          source,
          markdown: await response.text(),
        };
      }),
    );

    const payload = buildPayload(docs);
    writeCache(payload);
    usePayload(payload);
    setSync("已同步 GitHub 最新内容");
  } catch (error) {
    console.error(error);
    if (fallback) {
      usePayload(fallback);
      setSync("GitHub 暂时无法访问，已显示上一次缓存", "warning");
      return;
    }
    setLoading(false);
    setSync("GitHub 内容暂时无法访问，请稍后重试", "error");
    els.emptyCard.classList.remove("hidden");
    els.emptyCard.querySelector("strong").textContent = "读取失败";
    els.emptyCard.querySelector("p").textContent =
      "请检查当前网络是否能访问 raw.githubusercontent.com，或稍后点击刷新。";
  }
}

function buildPayload(docs) {
  const extracted = docs.flatMap(({ source, markdown }, sourceIndex) =>
    extractCases(markdown, source, sourceIndex),
  );
  const deduped = dedupeByPrompt(extracted);

  return {
    cases: deduped,
    stats: {
      extracted: extracted.length,
      deduped: deduped.length,
      sources: RAW_SOURCES.length,
      updatedAt: new Date().toISOString(),
    },
  };
}

function extractCases(markdown, source, sourceIndex) {
  const text = prepareMarkdown(markdown);
  const headings = collectHeadings(text);
  const cases = [];

  headings
    .filter((heading) => heading.level === 3)
    .forEach((heading, index) => {
      const next = headings.find((item) => item.index > heading.index && item.level <= 3);
      const block = text.slice(heading.end, next ? next.index : text.length);
      const prompt = extractPrompt(block);
      if (!prompt) return;

      const parent = findParentHeading(headings, heading);
      const title = cleanTitle(heading.title);
      const images = uniqueArray(extractImages(`${heading.raw}\n${block}`, source.rawUrl));
      const category = detectCategory(`${parent?.title || ""} ${title} ${prompt}`);
      const sourceLinks = extractSourceLinks(block, source.githubUrl);
      const line = lineNumberAt(text, heading.index);

      cases.push({
        id: hashText(normalizePrompt(prompt)),
        title,
        prompt,
        category,
        images,
        previewImage: images[0] || "",
        sourceId: source.id,
        sourceLabel: source.label,
        sourceRepo: source.repo,
        sourceIndex,
        order: sourceIndex * 10000 + index,
        originalUrl: `${source.githubUrl}#L${line}`,
        sourceLinks,
        normalizedPrompt: normalizePrompt(prompt),
      });
    });

  return cases;
}

function prepareMarkdown(markdown) {
  return markdown
    .replace(/\r\n?/g, "\n")
    .replace(/([^\n#])(#{2,3}\s+)/g, "$1\n$2")
    .replace(/([^\n])(\*\*提示词[:：]?\*\*)/g, "$1\n$2")
    .replace(/([^\n])(\*\*来源[:：]?\*\*)/g, "$1\n$2")
    .replace(/([^\n])(```)/g, "$1\n$2")
    .replace(/\n{3,}/g, "\n\n");
}

function collectHeadings(text) {
  const regex = /^(#{2,3})\s+(.+?)\s*#*\s*$/gm;
  const headings = [];
  let match;
  while ((match = regex.exec(text))) {
    headings.push({
      level: match[1].length,
      title: stripMarkdown(match[2]),
      raw: match[0],
      index: match.index,
      end: regex.lastIndex,
    });
  }
  return headings;
}

function findParentHeading(headings, heading) {
  const previous = headings.filter((item) => item.index < heading.index && item.level === 2);
  return previous[previous.length - 1] || null;
}

function extractPrompt(block) {
  const labeledCode = block.match(
    /(?:\*\*?\s*)?(?:提示词|Prompt|prompt)\s*[:：]?(?:\s*\*\*)?\s*```[a-zA-Z0-9_-]*\s*([\s\S]*?)```/i,
  );
  if (labeledCode) return cleanPrompt(labeledCode[1]);

  const afterLabel = block.match(/(?:提示词|Prompt|prompt)\s*[:：]\s*([\s\S]*?)(?:\n\s*(?:\*\*来源|#{2,3}\s+)|$)/i);
  if (afterLabel) {
    const cleaned = cleanPrompt(afterLabel[1]);
    if (cleaned.length > 20) return cleaned;
  }

  return "";
}

function cleanPrompt(value) {
  return stripMarkdown(value)
    .replace(/^[-*+]\s+/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function cleanTitle(title) {
  return title
    .replace(/^例\s*\d+\s*[:：-]?\s*/i, "")
    .replace(/^\d+\s*[.、:：-]?\s*/, "")
    .trim() || "未命名案例";
}

function extractImages(text, rawUrl) {
  const markdownImages = [...text.matchAll(/!\[[^\]]*]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)];
  const htmlImages = [...text.matchAll(/<img[^>]+src=["']([^"']+)["'][^>]*>/gi)];
  return [...markdownImages, ...htmlImages]
    .map((match) => resolveUrl(match[1], rawUrl))
    .filter(Boolean);
}

function extractSourceLinks(block, fallbackUrl) {
  const links = [];
  const sourceBlock = block.match(/(?:\*\*来源[:：]?\*\*|来源[:：])([\s\S]*?)(?:\n\s*(?:\*\*提示词|```|#{2,3}\s+)|$)/i);
  const target = sourceBlock ? sourceBlock[1] : block;
  [...target.matchAll(/\[([^\]]+)]\(([^)]+)\)/g)].forEach((match) => {
    links.push({
      label: stripMarkdown(match[1]) || "来源链接",
      url: resolveUrl(match[2], fallbackUrl),
    });
  });
  return links.slice(0, 5);
}

function resolveUrl(url, baseUrl) {
  if (!url || url.startsWith("#")) return "";
  if (/^https?:\/\//i.test(url)) return url;
  try {
    return new URL(url, baseUrl).toString();
  } catch {
    return url;
  }
}

function detectCategory(text) {
  const value = text.toLowerCase();
  let winner = { category: "其他", score: 0 };
  CATEGORY_RULES.forEach(([category, words]) => {
    const score = words.reduce((sum, word) => sum + (value.includes(word.toLowerCase()) ? 1 : 0), 0);
    if (score > winner.score) winner = { category, score };
  });
  return winner.category;
}

function dedupeByPrompt(items) {
  const map = new Map();
  items.forEach((item) => {
    const key = hashText(item.normalizedPrompt);
    const existing = map.get(key);
    if (!existing) {
      map.set(key, { ...item, id: key, duplicates: [] });
      return;
    }

    existing.images = uniqueArray([...existing.images, ...item.images]);
    existing.previewImage = existing.previewImage || item.previewImage;
    existing.duplicates.push({
      sourceLabel: item.sourceLabel,
      sourceRepo: item.sourceRepo,
      originalUrl: item.originalUrl,
    });
  });
  return [...map.values()];
}

function usePayload(payload) {
  state.cases = payload.cases || [];
  state.stats = payload.stats || state.stats;
  setLoading(false);
  renderStats();
  renderSourceSelect();
  applyFilters();
}

function renderStats() {
  els.totalCount.textContent = state.stats.extracted || 0;
  els.dedupedCount.textContent = state.stats.deduped || state.cases.length;
  els.sourceCount.textContent = state.stats.sources || RAW_SOURCES.length;
  els.updatedAt.textContent = state.stats.updatedAt
    ? new Intl.DateTimeFormat("zh-CN", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(state.stats.updatedAt))
    : "-";
}

function renderSourceSelect() {
  const options = ["全部来源", ...RAW_SOURCES.map((source) => source.label)];
  els.sourceSelect.innerHTML = options
    .map((option) => `<option value="${escapeAttr(option)}">${escapeHtml(option)}</option>`)
    .join("");
  els.sourceSelect.value = state.selectedSource;
}

function applyFilters() {
  const search = state.search.toLowerCase();
  let items = state.cases.filter((item) => {
    const matchCategory = state.selectedCategory === "全部" || item.category === state.selectedCategory;
    const matchSource = state.selectedSource === "全部来源" || item.sourceLabel === state.selectedSource;
    const haystack = [
      item.title,
      item.prompt,
      item.category,
      item.sourceLabel,
      item.sourceRepo,
    ].join(" ").toLowerCase();
    return matchCategory && matchSource && (!search || haystack.includes(search));
  });

  if (state.sort === "category") {
    items = [...items].sort((a, b) => {
      const categoryDiff = CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category);
      return categoryDiff || a.order - b.order;
    });
  } else if (state.sort === "title") {
    items = [...items].sort((a, b) => a.title.localeCompare(b.title, "zh-CN"));
  } else {
    items = [...items].sort((a, b) => a.order - b.order);
  }

  state.filtered = items;
  renderCategoryNav();
  renderCases();
  renderActiveFilterText();
}

function renderCategoryNav() {
  const counts = new Map([["全部", state.cases.length]]);
  state.cases.forEach((item) => counts.set(item.category, (counts.get(item.category) || 0) + 1));
  const categories = CATEGORY_ORDER.filter((category) => category === "全部" || counts.has(category));

  els.categoryNav.innerHTML = categories
    .map(
      (category) => `
        <button class="category-button${category === state.selectedCategory ? " active" : ""}" type="button" data-category="${escapeAttr(category)}">
          <span>${escapeHtml(category)}</span>
          <span>${counts.get(category) || 0}</span>
        </button>
      `,
    )
    .join("");

  els.categoryNav.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedCategory = button.dataset.category;
      applyFilters();
    });
  });
}

function renderCases() {
  els.resultCount.textContent = state.filtered.length;
  els.emptyCard.classList.toggle("hidden", state.filtered.length > 0 || !els.loadingCard.classList.contains("hidden"));
  els.caseGrid.innerHTML = "";

  const fragment = document.createDocumentFragment();
  state.filtered.forEach((item) => {
    const node = els.cardTemplate.content.firstElementChild.cloneNode(true);
    const imageButton = node.querySelector(".image-button");
    const image = node.querySelector(".case-image");

    if (item.previewImage) {
      image.src = item.previewImage;
      image.alt = `${item.title} 结果参考图`;
    } else {
      imageButton.classList.add("no-preview");
    }

    node.querySelector(".category-pill").textContent = item.category;
    node.querySelector(".source-pill").textContent = item.sourceLabel;
    node.querySelector(".case-title").textContent = item.title;
    node.querySelector(".prompt-preview").textContent = item.prompt;

    node.querySelector(".copy-button").addEventListener("click", async () => {
      await copyText(item.prompt);
      const button = node.querySelector(".copy-button");
      button.textContent = "已复制";
      setTimeout(() => {
        button.textContent = "复制提示词";
      }, 1200);
    });
    node.querySelector(".detail-button").addEventListener("click", () => openCaseDialog(item));
    imageButton.addEventListener("click", () => openCaseDialog(item));
    fragment.appendChild(node);
  });

  els.caseGrid.appendChild(fragment);
}

function openCaseDialog(item) {
  const sourceLinks = [
    `<a href="${escapeAttr(item.originalUrl)}" target="_blank" rel="noreferrer">原文位置</a>`,
    ...item.sourceLinks.map(
      (link) =>
        `<a href="${escapeAttr(link.url)}" target="_blank" rel="noreferrer">${escapeHtml(link.label)}</a>`,
    ),
    ...item.duplicates.map(
      (dup) =>
        `<a href="${escapeAttr(dup.originalUrl)}" target="_blank" rel="noreferrer">重复来源：${escapeHtml(dup.sourceLabel)}</a>`,
    ),
  ].join("");

  els.dialogContent.innerHTML = `
    <div class="dialog-grid">
      <div class="dialog-image-wrap">
        ${
          item.previewImage
            ? `<img src="${escapeAttr(item.previewImage)}" alt="${escapeAttr(item.title)} 结果参考图" />`
            : `<div class="notice-card"><strong>暂无参考图</strong></div>`
        }
      </div>
      <div class="dialog-info">
        <div class="case-meta">
          <span class="category-pill">${escapeHtml(item.category)}</span>
          <span class="source-pill">${escapeHtml(item.sourceLabel)}</span>
        </div>
        <h2>${escapeHtml(item.title)}</h2>
        <button class="primary-button" id="dialogCopyButton" type="button">复制提示词</button>
        <pre class="prompt-block">${escapeHtml(item.prompt)}</pre>
        <div class="source-links">${sourceLinks}</div>
      </div>
    </div>
  `;

  els.dialogContent.querySelector("#dialogCopyButton").addEventListener("click", async (event) => {
    await copyText(item.prompt);
    event.currentTarget.textContent = "已复制";
    setTimeout(() => {
      event.currentTarget.textContent = "复制提示词";
    }, 1200);
  });

  els.dialog.showModal();
}

function renderActiveFilterText() {
  const parts = [];
  parts.push(state.selectedCategory === "全部" ? "全部分类" : state.selectedCategory);
  if (state.selectedSource !== "全部来源") parts.push(state.selectedSource);
  if (state.search) parts.push(`搜索：“${state.search}”`);
  els.activeFilterText.textContent = parts.join(" / ");
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
}

function lineNumberAt(text, index) {
  return text.slice(0, index).split("\n").length;
}

function stripMarkdown(text) {
  return text
    .replace(/<[^>]+>/g, "")
    .replace(/!\[[^\]]*]\([^)]+\)/g, "")
    .replace(/\[([^\]]+)]\([^)]+\)/g, "$1")
    .replace(/`{1,3}/g, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/^>\s?/gm, "")
    .trim();
}

function normalizePrompt(text) {
  const punctuation = {
    "，": ",",
    "。": ".",
    "！": "!",
    "？": "?",
    "；": ";",
    "：": ":",
    "（": "(",
    "）": ")",
    "【": "[",
    "】": "]",
    "“": '"',
    "”": '"',
    "‘": "'",
    "’": "'",
    "、": ",",
  };
  return text
    .toLowerCase()
    .replace(/[，。！？；：（）【】“”‘’、]/g, (char) => punctuation[char] || char)
    .replace(/\s+/g, " ")
    .trim();
}

function hashText(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `case_${(hash >>> 0).toString(16)}`;
}

function uniqueArray(values) {
  return [...new Set(values.filter(Boolean))];
}

function setLoading(isLoading) {
  els.loadingCard.classList.toggle("hidden", !isLoading);
  els.refreshButton.disabled = isLoading;
}

function setSync(message, type = "normal") {
  els.syncState.textContent = message;
  els.syncState.classList.toggle("is-error", type === "error");
  els.syncState.classList.toggle("is-warning", type === "warning");
}

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY));
  } catch {
    return null;
  }
}

function writeCache(payload) {
  localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), payload }));
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/`/g, "&#096;");
}
