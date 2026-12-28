(() => {
  const messages = {
    en: { empty: "Enter a treatment, topic or location.", noResults: "No pages matched. Try a shorter or different search.", results: count => `${count} result${count === 1 ? "" : "s"} shown${count === 40 ? " (maximum shown)" : ""}.`, error: "Search is temporarily unavailable. Please try again later." },
    fr: { empty: "Saisissez un soin, un sujet ou un lieu.", noResults: "Aucune page trouvée. Essayez une recherche plus courte ou différente.", results: count => `${count} résultat${count === 1 ? "" : "s"} affiché${count === 1 ? "" : "s"}${count === 40 ? " (maximum affiché)" : ""}.`, error: "La recherche est temporairement indisponible. Réessayez plus tard." },
    es: { empty: "Introduce un tratamiento, tema o lugar.", noResults: "No se encontraron páginas. Prueba con una búsqueda más corta o diferente.", results: count => `${count} resultado${count === 1 ? "" : "s"} mostrado${count === 1 ? "" : "s"}${count === 40 ? " (máximo mostrado)" : ""}.`, error: "La búsqueda no está disponible temporalmente. Inténtalo más tarde." },
    de: { empty: "Geben Sie eine Behandlung, ein Thema oder einen Ort ein.", noResults: "Keine passenden Seiten. Versuchen Sie eine kürzere oder andere Suche.", results: count => `${count} Ergebnis${count === 1 ? "" : "se"} angezeigt${count === 40 ? " (Höchstzahl)" : ""}.`, error: "Die Suche ist vorübergehend nicht verfügbar. Bitte versuchen Sie es später erneut." },
    ar: { empty: "أدخل علاجاً أو موضوعاً أو موقعاً.", noResults: "لم يتم العثور على صفحات. جرّب بحثاً أقصر أو مختلفاً.", results: count => `عدد النتائج المعروضة: ${count}${count === 40 ? " (الحد الأقصى)" : ""}.`, error: "البحث غير متاح مؤقتاً. يرجى المحاولة لاحقاً." },
    zh: { empty: "请输入护理项目、主题或地点。", noResults: "没有找到匹配页面。请尝试更短或不同的搜索词。", results: count => `显示 ${count} 条结果${count === 40 ? "（已达上限）" : ""}。`, error: "搜索暂时不可用，请稍后重试。" },
    it: { empty: "Inserisci un trattamento, un argomento o un luogo.", noResults: "Nessuna pagina corrispondente. Prova una ricerca più breve o diversa.", results: count => `${count} risultat${count === 1 ? "o" : "i"} mostrati${count === 40 ? " (massimo)" : ""}.`, error: "La ricerca non è temporaneamente disponibile. Riprova più tardi." },
    pt: { empty: "Introduza um tratamento, tema ou local.", noResults: "Não foram encontradas páginas. Experimente uma pesquisa mais curta ou diferente.", results: count => `${count} resultado${count === 1 ? "" : "s"} apresentado${count === 1 ? "" : "s"}${count === 40 ? " (máximo)" : ""}.`, error: "A pesquisa está temporariamente indisponível. Tente novamente mais tarde." },
    ru: { empty: "Введите процедуру, тему или место.", noResults: "Совпадений не найдено. Попробуйте более короткий или другой запрос.", results: count => `Показано результатов: ${count}${count === 40 ? " (максимум)" : ""}.`, error: "Поиск временно недоступен. Попробуйте позже." },
  };
  const locale = (document.documentElement.lang || "en").slice(0, 2).toLowerCase();
  const copy = messages[locale] || messages.en;
  const toggles = document.querySelectorAll(".site-nav-toggle");
  for (const toggle of toggles) {
    const menu = document.getElementById(toggle.getAttribute("aria-controls"));
    if (!menu) continue;
    toggle.addEventListener("click", () => {
      const expanded = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!expanded));
      menu.classList.toggle("is-open", !expanded);
    });
  }

  // Mark the current section so the same navigation remains useful on deep pages.
  const normalizePath = path => {
    const withoutIndex = path.replace(/index\.html$/i, "");
    return withoutIndex.endsWith("/") ? withoutIndex : `${withoutIndex}/`;
  };
  const currentPath = normalizePath(window.location.pathname);
  document.querySelectorAll(".site-nav-primary, .nav-explore-links a").forEach(link => {
    const targetPath = normalizePath(new URL(link.href, window.location.href).pathname);
    if (targetPath !== "/" && (currentPath === targetPath || currentPath.startsWith(targetPath))) {
      link.setAttribute("aria-current", "page");
    }
  });

  const form = document.getElementById("site-search-page-form");
  if (!form) return;
  const input = document.getElementById("site-search-page-input");
  const status = document.getElementById("site-search-status");
  const results = document.getElementById("site-search-results");
  const params = new URLSearchParams(window.location.search);
  input.value = params.get("q") || "";
  let searchIndex;

  function normalize(value) {
    return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
  }

  function render() {
    const query = normalize(input.value.trim());
    results.replaceChildren();
    if (!query) {
      status.textContent = copy.empty;
      return;
    }

    const terms = query.split(/\s+/).filter(Boolean);
    const matches = searchIndex.map(page => {
      const title = normalize(page.title);
      const description = normalize(page.description);
      const content = normalize(page.content);
      const searchable = `${title} ${description} ${content}`;
      if (!terms.every(term => searchable.includes(term))) return null;
      const score = terms.reduce((total, term) => total
        + (title.includes(term) ? 8 : 0)
        + (description.includes(term) ? 4 : 0)
        + (content.includes(term) ? 1 : 0), 0);
      return { ...page, score };
    }).filter(Boolean).sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, 40);

    status.textContent = matches.length ? copy.results(matches.length) : copy.noResults;

    for (const match of matches) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = match.url;
      link.textContent = match.title;
      const snippet = document.createElement("p");
      snippet.textContent = match.description || match.content.slice(0, 220);
      item.append(link, snippet);
      results.append(item);
    }
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    const query = input.value.trim();
    const url = new URL(window.location.href);
    if (query) url.searchParams.set("q", query);
    else url.searchParams.delete("q");
    window.history.pushState({}, "", url);
    render();
  });
  window.addEventListener("popstate", () => {
    input.value = new URLSearchParams(window.location.search).get("q") || "";
    render();
  });

  fetch("/search-index.json")
    .then(response => {
      if (!response.ok) throw new Error(`Search index request failed (${response.status}).`);
      return response.json();
    })
    .then(index => {
      if (!Array.isArray(index)) throw new Error("Search index has an invalid format.");
      searchIndex = index;
      render();
    })
    .catch(error => {
      status.textContent = copy.error;
      console.error(error);
    });
})();
