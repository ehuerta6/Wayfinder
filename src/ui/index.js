// Wayfinder UI: docked progress, persistent banners, Hub drawer, and review modals.
import WayfinderCore from "../core.js";
import WayfinderFilter from "../filter.js";
import WayfinderTransitions from "../transitions.js";
import { injectStyles } from "./styles.js";
import { createHud } from "./hud.js";
import { createConfirmModal } from "./confirm-modal.js";
import { createFilterModal } from "./filter-modal.js";
import { crawlerModal } from "./crawler-modal.js";
import { createCrawlerPreviewModal } from "./crawler-preview-modal.js";
import { createTuneModal } from "./tune-modal.js";

export function createUI({
  Core = WayfinderCore,
  Filter = WayfinderFilter,
  Transitions = WayfinderTransitions,
} = {}) {
  injectStyles(document);
  const hud = createHud();
  return {
    confirm: createConfirmModal(Core),
    filterModal: createFilterModal(Core, Filter),
    crawlerModal,
    crawlerPreviewModal: createCrawlerPreviewModal(Core),
    tune: createTuneModal(Transitions),
    ...hud,
  };
}
