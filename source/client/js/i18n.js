/* Switch between English and Traditional Chinese.
 * Retain original labels when switching languages.
 * Translate display text and preserve form values and URLs.
 * Observe dynamic cards, dialogs and notifications. */
window.MeowI18n = (() => {
  const KEY = "meowhome-language";
  const dictionary = window.MeowTranslations;
  const originals = new WeakMap();
  const attributeOriginals = new WeakMap();
  const reverse = new Map(
    Object.entries(dictionary).map(([en, zh]) => [zh, en]),
  );
  const ignored =
    "script,style,svg,textarea,[contenteditable],[data-no-translate]";
  const attributes = ["placeholder", "aria-label", "title", "alt", "label"];
  const normalize = (text) => text.replace(/\s+/g, " ").trim();
  let language = "en",
    observer,
    queued = false;
  try {
    if (localStorage.getItem(KEY) === "zh-Hant") language = "zh-Hant";
  } catch {}
  function t(text) {
    const value = normalize(String(text));
    if (language === "en") return reverse.get(value) || value;
    if (dictionary[value]) return dictionary[value];
    if (reverse.has(value)) return value;
    const rules = [
      [/^Please enter at least (\d+) characters\.$/, (_, n) => `請輸入至少 ${n} 個字元。`],
      [/^Please enter at most (\d+) characters\.$/, (_, n) => `請輸入最多 ${n} 個字元。`],
      [/^(\d+) cats available$/, (_, n) => `目前有 ${n} 隻待領養貓咪`],
      [/^(\d+) cats? found$/, (_, n) => `共 ${n} 隻貓咪符合條件`],
      [
        /^(\d+) companions? (looking for a home|found)(.*)$/,
        (_, n, status, suffix) =>
          `共 ${n} 隻${status === "looking for a home" ? "待領養貓咪" : "貓咪符合條件"}${suffix ? " · 慢慢了解牠們的個性。" : ""}`,
      ],
      [/^Hello, I'm (.+)\.$/, (_, name) => `你好，我是 ${name}。`],
      [/^Hello, (.+)\.$/, (_, name) => `你好，${name}。`],
      [/^I'd love to meet (.+)$/, (_, name) => `我想認識 ${name}`],
      [/^A first hello to (.+)\.$/, (_, name) => `向 ${name} 說聲你好。`],
      [/^Meet (.+?)( ↗)?$/, (_, name, arrow) => `認識 ${name}${arrow || ""}`],
      [
        /^(Unsave|Save) (.+)$/,
        (_, action, name) =>
          `${action === "Save" ? "收藏" : "取消收藏"} ${name}`,
      ],
      [/^Shared by (.+)$/, (_, name) => `由 ${name} 發布`],
      [/^Life with (.+)$/, (_, name) => `與 ${name} 的生活`],
      [/^Update (.+)'s story\.$/, (_, name) => `更新 ${name} 的故事。`],
      [
        /^Question (\d+) of (\d+)$/,
        (_, n, total) => `第 ${n} 題，共 ${total} 題`,
      ],
      [/^(\d+) of (\d+) ready$/, (_, n, total) => `已完成 ${n} / ${total} 項`],
      [/^Incoming applications \((\d+)\)$/, (_, n) => `收到的申請（${n}）`],
      [/^(\d+) applications?$/, (_, n) => `${n} 份申請`],
      [
        /^(Applied|Listed) (\d{4}-\d{2}-\d{2})$/,
        (_, type, date) =>
          `${type === "Applied" ? "申請於" : "發布於"} ${date}`,
      ],
      [/^(\d+) months?$/, (_, n) => `${n} 個月`],
      [/^(\d+) years?$/, (_, n) => `${n} 歲`],
      [/^Page (\d+)$/, (_, n) => `第 ${n} 頁`],
      [/^Page (\d+) of (\d+)$/, (_, n, total) => `第 ${n} 頁，共 ${total} 頁`],
    ];
    for (const [pattern, replace] of rules)
      if (pattern.test(value)) return value.replace(pattern, replace);
    // Translate compound labels one part at a time.
    for (const separator of [" | ", " · ", " → "])
      if (value.includes(separator))
        return value.split(separator).map(t).join(separator);
    if (value.includes(", ")) {
      const parts = value.split(", ");
      if (parts.some((p) => dictionary[p])) return parts.map(t).join("，");
    }
    return value;
  }
  function sourceFor(node, current, map) {
    const saved = map.get(node);
    if (saved && current === saved.output) return saved.source;
    return current;
  }
  function translateText(node) {
    if (
      !node.parentElement ||
      node.parentElement.closest(ignored) ||
      !normalize(node.nodeValue)
    )
      return;
    const source = sourceFor(node, node.nodeValue, originals);
    const core = normalize(source),
      translated = language === "en" ? reverse.get(core) || core : t(core);
    const output =
      translated === core
        ? source
        : source.replace(/\S(?:[\s\S]*\S)?/, translated);
    originals.set(node, { source, output });
    if (node.nodeValue !== output) node.nodeValue = output;
  }
  function apply() {
    queued = false;
    observer?.disconnect();
    // Keep option values stable while translating their labels.
    document.querySelectorAll("option:not([value])").forEach((option) => {
      option.value = normalize(option.textContent);
    });
    document.documentElement.lang = language;
    const switcher = document.querySelector('[data-language="zh-Hant"]');
    if (switcher) switcher.setAttribute("aria-label",
      language === "en" ? "Switch to Traditional Chinese" : "切換至繁體中文");
    const walker = document.createTreeWalker(
      document.documentElement,
      NodeFilter.SHOW_TEXT,
    );
    let node;
    while ((node = walker.nextNode())) translateText(node);
    document
      .querySelectorAll("[placeholder],[aria-label],[title],[alt],[label]")
      .forEach((el) => {
        if (el.closest("[data-no-translate]")) return;
        let saved = attributeOriginals.get(el) || {};
        for (const attr of attributes) {
          if (!el.hasAttribute(attr)) continue;
          const current = el.getAttribute(attr),
            prior = saved[attr];
          const source =
            prior && current === prior.output ? prior.source : current;
          const output =
            language === "en" ? reverse.get(source) || source : t(source);
          saved[attr] = { source, output };
          if (current !== output) el.setAttribute(attr, output);
        }
        attributeOriginals.set(el, saved);
      });
    document
      .querySelectorAll("[data-language]")
      .forEach((button) =>
        button.setAttribute(
          "aria-pressed",
          button.dataset.language === language,
        ),
      );
    observer?.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: attributes,
    });
  }
  function schedule() {
    if (!queued) {
      queued = true;
      queueMicrotask(apply);
    }
  }
  function setLanguage(value) {
    if (!["en", "zh-Hant"].includes(value)) return;
    language = value;
    try {
      localStorage.setItem(KEY, value);
    } catch {}
    apply();
    document.dispatchEvent(
      new CustomEvent("language-changed", { detail: { language } }),
    );
  }
  // Render both the question and the action buttons in the selected language.
  function confirmAction(message) {
    return new Promise((resolve) => {
      const dialog = document.createElement("dialog");
      dialog.className = "dialog confirmation";
      dialog.setAttribute("aria-labelledby", "confirm-question");
      dialog.innerHTML = `<div class="dialog-inner">
        <p id="confirm-question"></p>
        <div class="button-row">
          <button type="button" class="btn btn-outline btn-small" autofocus>Cancel</button>
          <button type="button" class="btn btn-small" data-confirm>Confirm</button>
        </div></div>`;
      dialog.querySelector("p").textContent = message;
      dialog.querySelector("button").onclick = () => dialog.close();
      dialog.querySelector("[data-confirm]").onclick = () => dialog.close("yes");
      dialog.onclose = () => {
        dialog.remove();
        resolve(dialog.returnValue === "yes");
      };
      document.body.append(dialog);
      dialog.showModal();
    });
  }
  function init() {
    observer = new MutationObserver(schedule);
    apply();
    document
      .querySelectorAll("[data-language]")
      .forEach((button) =>
        button.addEventListener("click", () =>
          setLanguage(button.dataset.language),
        ),
      );
    window.addEventListener("storage", (e) => {
      if (e.key === KEY)
        setLanguage(e.newValue === "zh-Hant" ? "zh-Hant" : "en");
    });
  }
  document.addEventListener("DOMContentLoaded", init);
  return {
    t,
    apply,
    setLanguage,
    getLanguage: () => language,
    confirm: confirmAction,
  };
})();
