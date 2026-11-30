/* discover.js：组合筛选、搜索防抖、排序、分页和可见页面的自动刷新。 */
document.addEventListener("DOMContentLoaded", async () => {
  if (!(await MeowStore.ready)) return;
  const form = document.getElementById("filter-form"),
    search = document.getElementById("cat-search"),
    sort = document.getElementById("sort");
  const keys = ["breed", "age", "gender", "location"];
  const resultsGrid = document.getElementById("cat-results");
  const resultCount = document.getElementById("result-count");
  const activeFilters = document.getElementById("active-filters");
  const pagination = document.getElementById("pagination");
  let page = 1;
  let searchTimer = null;
  let requestId = 0;
  let fetching = false;
  let shown = null;
  const size = 6;
  const refreshInterval = 10000;
  // 手机端收起筛选；桌面始终显示左侧栏，CSS sticky 保持滚动位置。
  const panel = document.getElementById("filter-panel");
  const filterToggle = document.getElementById("filter-toggle");
  filterToggle.addEventListener("click", () => {
    const open = panel.classList.toggle("is-open");
    filterToggle.setAttribute("aria-expanded", open);
    filterToggle.textContent = open ? "Hide filters" : "Show filters";
  });
  function readURL() {
    const params = new URLSearchParams(location.search);
    keys.forEach((k) => {
      const el = form.elements[k];
      el.value = params.get(k) || "";
      if (el.selectedIndex < 0) el.value = "";
    });
    search.value = params.get("q") || "";
    sort.value = params.get("sort") || "newest";
    if (sort.selectedIndex < 0) sort.value = "newest";
    const requestedPage = Number(params.get("page"));
    page =
      Number.isSafeInteger(requestedPage) && requestedPage > 0
        ? requestedPage
        : 1;
    if (
      params.has("status") ||
      (params.has("page") && params.get("page") !== String(page))
    )
      updateURL(true);
  }
  function updateURL(replace = false) {
    const p = new URLSearchParams();
    keys.forEach((k) => {
      const v = form.elements[k].value;
      if (v) p.set(k, v);
    });
    if (search.value.trim()) p.set("q", search.value.trim());
    if (sort.value !== "newest") p.set("sort", sort.value);
    if (page > 1) p.set("page", page);
    const query = p.toString();
    history[replace ? "replaceState" : "pushState"](
      null,
      "",
      `discover.html${query ? "?" + query : ""}`,
    );
  }
  function replaceContent(container, html, preserveFocus) {
    const active = document.activeElement;
    const restoreFocus = preserveFocus && container.contains(active);
    const matchingControls = () =>
      [...container.querySelectorAll("a, button")].filter((control) =>
        ["href", "data-save", "data-page", "data-clear"].every(
          (key) => control.getAttribute(key) === active.getAttribute(key),
        ),
      );
    const index = restoreFocus ? matchingControls().indexOf(active) : -1;
    container.innerHTML = html;
    if (restoreFocus) {
      const replacement = matchingControls()[index];
      (replacement && !replacement.disabled ? replacement : resultCount).focus({
        preventScroll: true,
      });
    }
  }
  function savingFavourite() {
    return !!resultsGrid.querySelector("[data-save]:disabled");
  }
  async function render(automatic = false) {
    const id = ++requestId;
    fetching = true;
    const filter = Object.fromEntries(new FormData(form));
    const rawQuery = search.value.trim();
    const query =
      Object.entries(MeowTranslations).find(
        ([, translated]) =>
          translated.trim().toLowerCase() === rawQuery.toLowerCase(),
      )?.[0] || rawQuery;
    const params = new URLSearchParams({
      page: String(page),
      limit: String(size),
      sort: sort.value,
    });
    keys.forEach((key) => {
      if (filter[key]) params.set(key, filter[key]);
    });
    if (query) params.set("q", query);
    let result;
    try {
      result = await MeowStore.searchCats(params);
    } catch (error) {
      if (!automatic && id === requestId) MeowUI.toast(error.message);
      return false;
    } finally {
      if (id === requestId) fetching = false;
    }
    if (id !== requestId) return false;
    if (
      automatic &&
      (document.hidden || searchTimer !== null || savingFavourite())
    )
      return false;
    const cats = result.items,
      pages = result.pages;
    MeowStore.setSearchResults(cats);
    if (page !== result.page) {
      page = result.page;
      updateURL(true);
    }
    const snapshot = {
      cats: JSON.stringify(cats),
      filters: JSON.stringify(keys.map((key) => filter[key])),
      total: result.total,
      page,
      pages,
    };
    if (snapshot.total !== shown?.total)
      resultCount.textContent = `${snapshot.total} cats found`;
    if (snapshot.cats !== shown?.cats) {
      replaceContent(
        resultsGrid,
        cats.map((cat) => MeowUI.catCard(cat)).join("") ||
          MeowUI.empty(
            "No matching cats",
            "Try another combination or clear the filters.",
            "discover.html",
            "Clear filters",
          ),
        automatic,
      );
    }
    if (snapshot.filters !== shown?.filters) {
      const chips = keys
        .filter((key) => filter[key])
        .map(
          (key) =>
            `<button class="filter-chip" data-clear="${key}" type="button">${MeowUI.escapeHTML(form.elements[key].selectedOptions[0].textContent)}<span aria-hidden="true">×</span><span class="sr-only">Remove filter</span></button>`,
        )
        .join("");
      replaceContent(activeFilters, chips, automatic);
    }
    // 即使筛选后只有一页，也显示页号；无结果时隐藏分页。
    if (
      page !== shown?.page ||
      pages !== shown?.pages ||
      Boolean(result.total) !== Boolean(shown?.total)
    ) {
      const controls = result.total
        ? `<button class="page-step" data-page="${page - 1}" type="button" ${page === 1 ? "disabled" : ""}>Previous</button>` +
          Array.from(
            { length: pages },
            (_, i) =>
              `<button class="page-number" data-page="${i + 1}" ${page === i + 1 ? 'aria-current="page"' : ""} aria-label="Page ${i + 1}" type="button">${i + 1}</button>`,
          ).join("") +
          `<button class="page-step" data-page="${page + 1}" type="button" ${page === pages ? "disabled" : ""}>Next</button><span class="pagination-summary">Page ${page} of ${pages}</span>`
        : "";
      replaceContent(pagination, controls, automatic);
      pagination.hidden = !result.total;
    }
    shown = snapshot;
    return true;
  }
  function cancelSearchTimer() {
    clearTimeout(searchTimer);
    searchTimer = null;
  }
  function change() {
    cancelSearchTimer();
    page = 1;
    updateURL();
    render();
  }
  form.addEventListener("change", change);
  sort.addEventListener("change", change);
  form.addEventListener("submit", (e) => e.preventDefault());
  search.addEventListener("input", () => {
    cancelSearchTimer();
    searchTimer = setTimeout(change, 250);
  });
  document.getElementById("clear-filters").addEventListener("click", () => {
    form.reset();
    search.value = "";
    sort.value = "newest";
    change();
  });
  activeFilters.addEventListener("click", (e) => {
    const b = e.target.closest("[data-clear]");
    if (b) {
      form.elements[b.dataset.clear].value = "";
      change();
    }
  });
  pagination.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-page]");
    if (!b || b.disabled || Number(b.dataset.page) === page) return;
    cancelSearchTimer();
    page = Number(b.dataset.page);
    updateURL();
    if (!(await render())) return;
    document
      .querySelector('.page-number[aria-current="page"]')
      ?.focus({ preventScroll: true });
    resultCount.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  });
  window.addEventListener("popstate", () => {
    cancelSearchTimer();
    readURL();
    render();
  });
  function refreshVisibleResults() {
    if (
      !document.hidden &&
      !fetching &&
      searchTimer === null &&
      !savingFavourite()
    )
      render(true);
  }
  document.addEventListener("visibilitychange", refreshVisibleResults);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) refreshVisibleResults();
  });
  setInterval(refreshVisibleResults, refreshInterval);
  readURL();
  render();
});
