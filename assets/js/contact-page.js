/*
 * Contact page: copy-to-clipboard for the email and phone rows, with a textarea fallback for
 * browsers that block the Clipboard API. Moved out of the HTML unchanged in behaviour.
 */
document.querySelectorAll(".contact-copy").forEach((button) => {
  const label = button.querySelector(".contact-copy-label");
  const original = label ? label.textContent : "";
  const originalAria = button.getAttribute("aria-label") || "Copy";
  let timer;
  button.addEventListener("click", async () => {
    const text = button.dataset.copy || "";
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      try {
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        ok = document.execCommand("copy");
        document.body.removeChild(area);
      } catch {
        ok = false;
      }
    }
    if (label) label.textContent = ok ? "Copied" : "Press Ctrl+C";
    button.setAttribute("data-copied", String(ok));
    button.setAttribute("aria-label", ok ? "Copied to clipboard" : "Copy failed");
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (label) label.textContent = original;
      button.removeAttribute("data-copied");
      button.setAttribute("aria-label", originalAria);
    }, 1800);
  });
});
