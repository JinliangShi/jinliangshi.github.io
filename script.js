const root = document.documentElement;
const toggle = document.querySelector(".theme-toggle");
const languageToggle = document.querySelector(".language-toggle");
const savedTheme = localStorage.getItem("theme");
const savedLanguage = localStorage.getItem("language") || "en";
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

if (savedTheme || prefersDark) {
  root.dataset.theme = savedTheme || "dark";
}

function setLanguage(language) {
  root.dataset.lang = language;
  root.lang = language === "zh" ? "zh-CN" : "en";
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = element.dataset[language];
  });
  if (languageToggle) {
    languageToggle.textContent = language === "zh" ? "EN" : "中文";
    languageToggle.setAttribute("aria-label", language === "zh" ? "Switch to English" : "切换到中文");
  }
  localStorage.setItem("language", language);
}

setLanguage(savedLanguage);

toggle?.addEventListener("click", () => {
  const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = nextTheme;
  localStorage.setItem("theme", nextTheme);
});

languageToggle?.addEventListener("click", () => {
  setLanguage(root.dataset.lang === "zh" ? "en" : "zh");
});

document.getElementById("year").textContent = new Date().getFullYear();

// Keep the HTML count as a fallback when GitHub is unavailable.
async function syncRepositoryStars(card) {
  const stars = card.querySelector('[aria-label="Stars"]');
  const url = new URL(card.href);
  const repository = url.pathname.replace(/^\/|\/$/g, "");
  if (!stars || url.hostname !== "github.com" || repository.split("/").length !== 2) return;

  const cacheKey = `github-stars:${repository}`;
  const cacheDuration = 60 * 60 * 1000;
  const validCount = (count) => Number.isSafeInteger(count) && count >= 0;
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey));
    if (cached && validCount(cached.count)) {
      stars.textContent = `★ ${cached.count}`;
      const age = Date.now() - cached.updatedAt;
      if (Number.isFinite(age) && age >= 0 && age < cacheDuration) return;
    }
  } catch {
    // Storage may be disabled or contain an invalid cache entry.
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(`https://api.github.com/repos/${repository}`, {
      headers: { Accept: "application/vnd.github+json" },
      signal: controller.signal,
    });
    if (!response.ok) return;
    const data = await response.json();
    if (!validCount(data.stargazers_count)) return;
    stars.textContent = `★ ${data.stargazers_count}`;
    try {
      localStorage.setItem(cacheKey, JSON.stringify({
        count: data.stargazers_count,
        updatedAt: Date.now(),
      }));
    } catch {
      // Rendering still works when browser storage is unavailable.
    }
  } catch {
    // Preserve the cached or HTML count on network errors and rate limits.
  } finally {
    clearTimeout(timeout);
  }
}

document.querySelectorAll("a.repo-card").forEach(syncRepositoryStars);
