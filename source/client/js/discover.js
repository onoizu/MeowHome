/* Filter, sort, paginate and refresh the adoption feed. */
document.addEventListener("DOMContentLoaded", async () => {
  if (!(await MeowStore.ready)) return;
  const form = document.getElementById("filter-form"),
    search = document.getElementById("cat-search"),
    sort = document.getElementById("sort");
  const filterNames = ["breed", "age", "gender", "location"];
  const resultsGrid = document.getElementById("cat-results");
  const resultCount = document.getElementById("result-count");
  const activeFilters = document.getElementById("active-filters");
  const pagination = document.getElementById("pagination");
  let page = 1;
  let searchTimer = null;
  let requestId = 0;
  let fetching = false;
  let shownResults = null;
  const pageSize = 6;
  const refreshInterval = 10000;
  // Collapse filters on mobile and keep the desktop panel visible.
  const panel = document.getElementById("filter-panel");
  const filterToggle = document.getElementById("filter-toggle");
  filterToggle.addEventListener("click", () => {
    const open = panel.classList.toggle("is-open");
    filterToggle.setAttribute("aria-expanded", open);
    filterToggle.textContent = open ? "Hide filters" : "Show filters";
  });
  function readFiltersFromURL() {
    const params = new URLSearchParams(location.search);
    filterNames.forEach((k) => {
      const el = form.elements[k];
      el.value = params.get(k) || "";
      if (el.selectedIndex < 0) el.value = "";
    });
    search.value = (params.get("q") || "").slice(0, 100);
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
      writeFiltersToURL(true);
  }
  function writeFiltersToURL(replace = false) {
    const p = new URLSearchParams();
    filterNames.forEach((k) => {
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
  function buildSearchParams(filters) {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(pageSize),
      sort: sort.value,
    });
    for (const name of filterNames) {
      if (filters[name]) params.set(name, filters[name]);
    }

    const query = search.value.trim();
    if (query) {
      // Translate search labels back to the English values used by the API.
      const translation = Object.entries(MeowTranslations).find(
        ([, label]) => label.trim().toLowerCase() === query.toLowerCase(),
      );
      params.set("q", translation?.[0] || query);
    }
    return params;
  }

  async function loadResults(automatic = false) {
    const currentRequest = ++requestId;
    fetching = true;
    const filters = Object.fromEntries(new FormData(form));
    let result;

    try {
      result = await MeowStore.searchCats(buildSearchParams(filters));
    } catch (error) {
      if (!automatic && currentRequest === requestId) MeowUI.toast(error.message);
      return false;
    } finally {
      if (currentRequest === requestId) fetching = false;
    }

    // Ignore stale responses when filters change during a request.
    if (currentRequest !== requestId) return false;
    if (
      automatic &&
      (document.hidden || searchTimer !== null || savingFavourite())
    )
      return false;

    MeowStore.setSearchResults(result.items);
    if (page !== result.page) {
      page = result.page;
      writeFiltersToURL(true);
    }
    renderResults(result, filters, automatic);
    return true;
  }

  function renderResults(result, filters, preserveFocus) {
    const { items: cats, pages, total } = result;
    const snapshot = {
      cats: JSON.stringify(cats),
      filters: JSON.stringify(filterNames.map((name) => filters[name])),
      total,
      page,
      pages,
    };

    if (total !== shownResults?.total)
      resultCount.textContent = total === 1 ? "1 cat found" : `${total} cats found`;

    if (snapshot.cats !== shownResults?.cats) {
      const cards = cats.map((cat) => MeowUI.catCard(cat)).join("");
      const html = cards || MeowUI.empty(
        "No matching cats",
        "Try another combination or clear the filters.",
        "discover.html",
        "Clear filters",
      );
      replaceContent(resultsGrid, html, preserveFocus);
    }

    if (snapshot.filters !== shownResults?.filters) {
      const chips = filterNames
        .filter((name) => filters[name])
        .map((name) => {
          const label = form.elements[name].selectedOptions[0].textContent;
          return `<button class="filter-chip" data-clear="${name}" type="button">${MeowUI.escapeHTML(label)}<span aria-hidden="true">×</span><span class="sr-only">Remove filter</span></button>`;
        })
        .join("");
      replaceContent(activeFilters, chips, preserveFocus);
    }

    if (
      page !== shownResults?.page ||
      pages !== shownResults?.pages ||
      Boolean(total) !== Boolean(shownResults?.total)
    ) {
      const controls = total ? paginationControls(pages) : "";
      replaceContent(pagination, controls, preserveFocus);
      pagination.hidden = !total;
    }
    shownResults = snapshot;
  }

  function paginationControls(pageCount) {
    const pageButtons = [];
    for (let number = 1; number <= pageCount; number += 1) {
      const current = page === number ? 'aria-current="page"' : "";
      pageButtons.push(
        `<button class="page-number" data-page="${number}" ${current} aria-label="Page ${number}" type="button">${number}</button>`,
      );
    }
    return `
      <button class="page-step" data-page="${page - 1}" type="button" ${page === 1 ? "disabled" : ""}>Previous</button>
      ${pageButtons.join("")}
      <button class="page-step" data-page="${page + 1}" type="button" ${page === pageCount ? "disabled" : ""}>Next</button>
      <span class="pagination-summary">Page ${page} of ${pageCount}</span>`;
  }
  function cancelSearchTimer() {
    clearTimeout(searchTimer);
    searchTimer = null;
  }
  function changeFilters() {
    cancelSearchTimer();
    page = 1;
    writeFiltersToURL();
    loadResults();
  }
  form.addEventListener("change", changeFilters);
  sort.addEventListener("change", changeFilters);
  form.addEventListener("submit", (e) => e.preventDefault());
  search.addEventListener("input", () => {
    cancelSearchTimer();
    searchTimer = setTimeout(changeFilters, 250);
  });
  document.getElementById("clear-filters").addEventListener("click", () => {
    form.reset();
    search.value = "";
    sort.value = "newest";
    changeFilters();
  });
  activeFilters.addEventListener("click", (e) => {
    const b = e.target.closest("[data-clear]");
    if (b) {
      form.elements[b.dataset.clear].value = "";
      changeFilters();
    }
  });
  pagination.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-page]");
    if (!b || b.disabled || Number(b.dataset.page) === page) return;
    cancelSearchTimer();
    page = Number(b.dataset.page);
    writeFiltersToURL();
    if (!(await loadResults())) return;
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
    readFiltersFromURL();
    loadResults();
  });
  function refreshVisibleResults() {
    if (
      !document.hidden &&
      !fetching &&
      searchTimer === null &&
      !savingFavourite()
    )
      loadResults(true);
  }
  document.addEventListener("visibilitychange", refreshVisibleResults);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) refreshVisibleResults();
  });
  setInterval(refreshVisibleResults, refreshInterval);
  readFiltersFromURL();
  loadResults();
});
