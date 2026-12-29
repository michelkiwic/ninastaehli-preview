(() => {
  const root = document.documentElement;
  const key = "nina-portfolio-paper";
  try {
    if (localStorage.getItem(key) === "white") root.dataset.portfolioPaper = "white";
  } catch {
    // The switch still works for the current page when storage is disabled.
  }

  document.addEventListener("DOMContentLoaded", () => {
    const button = document.querySelector(".paper-toggle");
    const chrome = document.querySelector('meta[name="theme-color"]');

    function update() {
      const black = root.dataset.portfolioPaper === "black";
      button.setAttribute("aria-pressed", String(black));
      chrome.content = black ? "#090909" : "#f7f7f7";
    }

    button.addEventListener("click", () => {
      const paper = root.dataset.portfolioPaper === "black" ? "white" : "black";
      root.dataset.portfolioPaper = paper;
      try { localStorage.setItem(key, paper); } catch {}
      update();
    });

    update();
    button.hidden = false;
  });
})();
