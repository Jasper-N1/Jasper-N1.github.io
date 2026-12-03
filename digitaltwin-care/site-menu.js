(() => {
  const toggle = document.querySelector(".primary-menu-toggle");
  const links = document.getElementById("primary-menu");
  const pricing = document.getElementById("pricing");
  const examples = links.querySelector(':scope > li > a[href="examples.html"]');
  let closeExamples;
  if (examples) {
    const item = examples.parentElement;
    const trigger = document.createElement("button");
    const options = document.createElement("div");
    trigger.type = "button";
    trigger.className = "primary-examples-trigger";
    trigger.innerHTML = 'Examples <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    trigger.setAttribute("aria-controls", "primary-example-options");
    trigger.setAttribute("aria-expanded", "false");
    options.id = "primary-example-options";
    options.className = "primary-example-options";
    options.hidden = true;
    for (const [label, href] of [["Jasper Middendorp", "examples.html"], ["Jean-Yves Sireau", "examples.html?example=jy"]]) {
      const link = document.createElement("a");
      link.textContent = label;
      link.href = href;
      options.append(link);
    }
    item.classList.add("primary-examples");
    examples.replaceWith(trigger, options);
    function showExamples(open) {
      options.hidden = !open;
      trigger.setAttribute("aria-expanded", String(open));
    }
    closeExamples = () => showExamples(false);
    trigger.addEventListener("click", () => showExamples(true));
    item.addEventListener("pointerenter", event => {
      if (event.pointerType === "mouse") showExamples(true);
    });
    item.addEventListener("pointerleave", event => {
      if (event.pointerType === "mouse" && !item.contains(document.activeElement)) closeExamples();
    });
    item.addEventListener("keydown", event => {
      if (event.key === "ArrowDown" && event.target === trigger) {
        event.preventDefault();
        showExamples(true);
        options.firstElementChild.focus();
      } else if (event.key === "Escape" && !options.hidden) {
        event.stopPropagation();
        closeExamples();
        trigger.focus();
      }
    });
    for (const event of ["focusin", "pointerdown"]) {
      document.addEventListener(event, action => {
        if (!item.contains(action.target)) closeExamples();
      });
    }
  }
  function setMenu(open) {
    if (!open) closeExamples?.();
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  }
  toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
  links.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!link) return;
    if (pricing && link.hash === "#pricing") pricing.open = true;
    setMenu(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || toggle.getAttribute("aria-expanded") !== "true") return;
    setMenu(false);
    toggle.focus();
  });
  function showPricing() {
    if (pricing && location.hash === "#pricing") pricing.open = true;
  }
  addEventListener("hashchange", showPricing);
  showPricing();
})();
