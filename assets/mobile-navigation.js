
(() => {
  const mobileQuery = window.matchMedia("(max-width: 780px)");
  let syncQueued = false;

  function routeRoot() {
    return location.hash.replace(/^#\/?/, "").split("/").filter(Boolean)[0] || "";
  }

  function activeQuestionSession() {
    return Boolean(document.querySelector(
      "#autosaved-session-app .session-page, #original-book-app .session-page, #study-topic-app .session-page, #app:not([hidden]) .session-page"
    ));
  }

  function go(route) {
    const target = `#/${route}`;
    if (location.hash === target) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    location.hash = target;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function ensureMenu() {
    let menu = document.getElementById("mobile-bottom-menu");
    if (menu) return menu;
    menu = document.createElement("nav");
    menu.id = "mobile-bottom-menu";
    menu.className = "mobile-bottom-menu";
    menu.setAttribute("aria-label", "Study modes");
    menu.innerHTML = `
      <button type="button" data-mobile-global-nav="study-topic"><span class="mobile-menu-icon" aria-hidden="true">▦</span><span>Study</span></button>
      <button type="button" data-mobile-global-nav="mock"><span class="mobile-menu-icon" aria-hidden="true">◷</span><span>Mock</span></button>
      <button type="button" data-mobile-global-nav="books"><span class="mobile-menu-icon" aria-hidden="true">▤</span><span>Books</span></button>
      <button type="button" data-mobile-global-nav="discussions"><span class="mobile-menu-icon" aria-hidden="true">◌</span><span>Discuss</span></button>
    `;
    menu.addEventListener("click", (event) => {
      const button = event.target.closest("[data-mobile-global-nav]");
      if (!button) return;
      go(button.dataset.mobileGlobalNav);
    });
    document.body.appendChild(menu);
    return menu;
  }

  function syncMenu() {
    syncQueued = false;
    const menu = ensureMenu();
    const shouldShow = mobileQuery.matches && !activeQuestionSession();
    menu.hidden = !shouldShow;
    document.documentElement.classList.toggle("mobile-global-menu-visible", shouldShow);

    const root = routeRoot();
    let active = "";
    if (root === "mock") active = "mock";
    else if (root === "books") active = "books";
    else if (root === "discussions" || root === "discussion") active = "discussions";
    else if (["study-topic", "revision", "exam"].includes(root)) active = "study-topic";
    menu.querySelectorAll("[data-mobile-global-nav]").forEach((button) => {
      const isActive = button.dataset.mobileGlobalNav === active;
      button.classList.toggle("active", isActive);
      if (isActive) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
  }

  function queueSync() {
    if (syncQueued) return;
    syncQueued = true;
    requestAnimationFrame(syncMenu);
  }

  const observer = new MutationObserver(queueSync);
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class"] });
  window.addEventListener("hashchange", queueSync);
  window.addEventListener("resize", queueSync, { passive: true });
  if (typeof mobileQuery.addEventListener === "function") mobileQuery.addEventListener("change", queueSync);
  else if (typeof mobileQuery.addListener === "function") mobileQuery.addListener(queueSync);
  queueSync();
})();
