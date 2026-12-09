(() => {
  const page = new URL(location.href);
  const siteRoot = document.documentElement.lang === "it-IT" ? "../" : "./";
  const visitKey = new URL(siteRoot, page).pathname + ":collage-seen";
  try {
    if (page.searchParams.get("enter") === "1") {
      sessionStorage.setItem(visitKey, "1");
      page.searchParams.delete("enter");
      history.replaceState(history.state, "", page);
    } else if (!page.hash && !sessionStorage.getItem(visitKey)) {
      location.replace(new URL("intro/", page).href);
    }
  } catch {
    // The portfolio is still accessible when session storage is disabled.
  }
})();

