(() => {
  const demo = document.querySelector("[data-notes-demo]");
  if (!demo) return;

  const tabs = [...demo.querySelectorAll('[role="tab"]')];
  const arrowOffsets = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };

  function show(index, focus = false) {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
    });
    if (focus) tabs[index].focus();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => show(index));
    tab.addEventListener("keydown", (event) => {
      if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        show(event.key === "Home" ? 0 : tabs.length - 1, true);
      } else if (event.key in arrowOffsets) {
        event.preventDefault();
        show((index + arrowOffsets[event.key] + tabs.length) % tabs.length, true);
      }
    });
  });
})();
