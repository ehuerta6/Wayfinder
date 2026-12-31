import { reviewRemoval } from "./removal-review.js";
import WayfinderCore from "../core.js";
import WayfinderFilter from "../filter.js";
import WayfinderTransitions from "../transitions.js";
import WayfinderSort from "../sort.js";
import WayfinderDedupe from "../dedupe.js";
import { injectStyles } from "./styles.js";
import { createHud } from "./hud.js";
import { createConfirmModal } from "./confirm-modal.js";
import { createGenreFilterModal } from "./genre-filter-modal.js";
import { createVibeFilterModal } from "./vibe-filter-modal.js";
import { createCustomFilterModal } from "./custom-filter-modal.js";
import { createSortModal } from "./sort-modal.js";
import { createDedupeModal } from "./dedupe-modal.js";
import { crawlerModal } from "./crawler-modal.js";
import { createCrawlerPreviewModal } from "./crawler-preview-modal.js";
import { createTuneModal } from "./tune-modal.js";
export function createUI({
  Core = WayfinderCore,
  Filter = WayfinderFilter,
  Transitions = WayfinderTransitions,
  Sort = WayfinderSort,
  Dedupe = WayfinderDedupe
} = {}) {
  injectStyles(document);
  const hud = createHud(Sort.SORT_METRICS);
  const customFilterModal = createCustomFilterModal(Core, Filter, Sort);
  return {
    reviewRemoval,
    confirm: createConfirmModal(Core),
    genreFilterModal: createGenreFilterModal(Core, Filter, Sort),
    vibeFilterModal: createVibeFilterModal(Core, Filter, Sort),
    customFilterModal,
    sortModal: createSortModal(Core, Sort),
    dedupeModal: createDedupeModal(Dedupe, Sort),
    crawlerModal,
    crawlerPreviewModal: createCrawlerPreviewModal(Core),
    tune: createTuneModal(Transitions),
    ...hud
  };
}
