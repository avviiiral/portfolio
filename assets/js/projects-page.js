/*
 * Projects page: the enlarged UI-preview dialog (previous/next, arrow keys, click outside to close)
 * and the catalogue filters. Moved out of the HTML unchanged in behaviour.
 */
const previewDialog = document.getElementById("project-preview-dialog");
const previewImage = document.getElementById("project-preview-dialog-image");
const previewTitle = document.getElementById("project-preview-dialog-title");
const previewCaption = document.getElementById("project-preview-dialog-caption");
const previewClose = document.getElementById("project-preview-close");
const previewPrev = document.getElementById("project-preview-prev");
const previewNext = document.getElementById("project-preview-next");
const previewCount = document.getElementById("project-preview-count");
const galleryTriggers = Array.from(document.querySelectorAll(".project-gallery-open"));
let previewIndex = 0;

function renderPreview(index) {
  const trigger = galleryTriggers[index];
  if (!trigger) return;
  previewIndex = index;
  previewImage.src = trigger.dataset.image;
  previewImage.alt = trigger.dataset.alt || "";
  previewTitle.textContent = trigger.getAttribute("aria-label").replace("Open enlarged preview: ", "");
  previewCaption.textContent = trigger.dataset.caption || "";
  if (previewCount) previewCount.textContent = `${index + 1} / ${galleryTriggers.length}`;
}

function stepPreview(delta) {
  if (!galleryTriggers.length) return;
  renderPreview((previewIndex + delta + galleryTriggers.length) % galleryTriggers.length);
}

if (previewDialog && previewImage) {
  galleryTriggers.forEach((trigger, index) => {
    trigger.addEventListener("click", () => {
      renderPreview(index);
      if (typeof previewDialog.showModal === "function") {
        previewDialog.showModal();
        previewClose.focus();
      }
    });
  });

  if (previewPrev) previewPrev.addEventListener("click", () => stepPreview(-1));
  if (previewNext) previewNext.addEventListener("click", () => stepPreview(1));
  previewDialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      stepPreview(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      stepPreview(1);
    }
  });

  previewClose.addEventListener("click", () => previewDialog.close());
  previewDialog.addEventListener("click", (event) => {
    if (event.target === previewDialog) previewDialog.close();
  });
  previewDialog.addEventListener("close", () => {
    previewImage.removeAttribute("src");
  });
}

const filterButtons = document.querySelectorAll(".filter-btn");
const cards = document.querySelectorAll(".project-card[data-category]");
filterButtons.forEach((button) => button.addEventListener("click", () => {
  const filter = button.dataset.filter;
  filterButtons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
  cards.forEach((card) => {
    card.hidden = !(filter === "all" || card.dataset.category.split(" ").includes(filter));
  });
  const moreDetails = document.querySelector(".project-more-details");
  if (moreDetails && filter !== "all") {
    moreDetails.open = Array.from(moreDetails.querySelectorAll(".project-card")).some((card) => !card.hidden);
  }
  document.querySelectorAll(".projects-grid[data-group]").forEach((grid) => {
    const group = grid.dataset.group;
    const visible = !!grid.querySelector(".project-card:not([hidden])");
    grid.hidden = !visible;
    document.querySelectorAll(`[data-for="${group}"]`).forEach((label) => {
      label.hidden = !visible;
    });
  });
}));
