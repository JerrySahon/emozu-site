(() => {
  const demo = document.querySelector("[data-notes-demo]");
  if (!demo) return;

  const tabs = [...demo.querySelectorAll('[role="tab"]')];
  const screens = [...demo.querySelectorAll('[role="tabpanel"]')];
  const context = demo.querySelector(".notes-chips");
  const chips = [...context.querySelectorAll("button")];
  const preview = demo.querySelector("[data-demo-preview]");
  let label = "Getting tense";

  function show(index, focus = false) {
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      screens[i].hidden = i !== index;
    });
    if (focus) tabs[index].focus();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => show(index));
    tab.addEventListener("keydown", (event) => {
      const offsets = { ArrowLeft: -1, ArrowRight: 1 };
      if (!(event.key in offsets)) return;
      event.preventDefault();
      show((index + offsets[event.key] + tabs.length) % tabs.length, true);
    });
  });

  demo.querySelectorAll("[data-note]").forEach((button) => {
    button.addEventListener("click", () => {
      label = button.dataset.note;
      demo.querySelector("[data-demo-label]").textContent = label;
      show(1, true);
    });
  });

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      chip.setAttribute("aria-pressed", String(chip.getAttribute("aria-pressed") !== "true"));
    });
  });

  preview.addEventListener("click", () => {
    const selected = chips.filter((chip) => chip.getAttribute("aria-pressed") === "true");
    demo.querySelector("[data-demo-result]").textContent = label;
    demo.querySelector("[data-demo-context]").textContent = selected.map((chip) => chip.textContent).join(" · ") || "No context added";
    show(2, true);
  });

  demo.querySelector("[data-demo-edit]").addEventListener("click", () => show(1, true));
})();
