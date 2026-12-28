(() => {
  const grid = document.getElementById("creator-directory-grid");
  if (!grid) return;
  const queryInput = document.getElementById("creator-query");
  const categorySelect = document.getElementById("creator-category");
  const platformSelect = document.getElementById("creator-platform");
  const count = document.getElementById("creator-directory-count");
  const prev = document.getElementById("creator-page-prev");
  const next = document.getElementById("creator-page-next");
  const pageStatus = document.getElementById("creator-page-status");
  const pageSize = 24;
  let records = [];
  let currentPage = 1;

  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[char]));

  function profileCard(creator) {
    return `<article class="card creator-card">
      <h3><a href="/creators/profiles/${esc(creator.slug)}/">${esc(creator.name)}</a></h3>
      <p>${esc(creator.focus)}</p>
      <p class="small"><a href="${esc(creator.profileUrl)}" target="_blank" rel="noopener noreferrer">View public ${esc(creator.platform)} profile</a></p>
    </article>`;
  }

  function filteredRecords() {
    const term = queryInput.value.trim().toLocaleLowerCase();
    const category = categorySelect.value;
    const platform = platformSelect.value;
    return records.filter(record => {
      const searchable = [record.name, record.focus, record.category, record.platform].join(" ").toLocaleLowerCase();
      return (!term || searchable.includes(term)) && (!category || record.category === category) && (!platform || record.platform === platform);
    });
  }

  function render(reset = false) {
    const filtered = filteredRecords();
    const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (reset) currentPage = 1;
    currentPage = Math.min(currentPage, pages);
    const start = (currentPage - 1) * pageSize;
    const visible = filtered.slice(start, start + pageSize);
    grid.innerHTML = visible.length
      ? visible.map(profileCard).join("")
      : '<p class="creator-empty">No profiles match these filters. Try a broader search or clear the filters.</p>';
    count.textContent = `${filtered.length.toLocaleString()} of ${records.length.toLocaleString()} profiles shown`;
    pageStatus.textContent = `Page ${currentPage} of ${pages}`;
    prev.disabled = currentPage <= 1;
    next.disabled = currentPage >= pages;
  }

  fetch("/creators/creators.json", { cache: "no-cache" })
    .then(response => {
      if (!response.ok) throw new Error("Creator data could not be loaded");
      return response.json();
    })
    .then(data => {
      records = Array.isArray(data) ? data : [];
      const categories = [...new Set(records.map(record => record.category).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b));
      categorySelect.insertAdjacentHTML("beforeend", categories
        .map(category => `<option value="${esc(category)}">${esc(category)}</option>`)
        .join(""));
      render(true);
    })
    .catch(() => {
      count.textContent = "The complete directory could not be loaded. The first profiles remain available above.";
    });

  queryInput.addEventListener("input", () => render(true));
  categorySelect.addEventListener("change", () => render(true));
  platformSelect.addEventListener("change", () => render(true));
  prev.addEventListener("click", () => { currentPage -= 1; render(); });
  next.addEventListener("click", () => { currentPage += 1; render(); });
})();
