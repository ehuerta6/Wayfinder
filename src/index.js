import WayfinderCore from "./core.js";
import WayfinderCrawler from "./crawler.js";
import WayfinderCrawlerAdapter from "./crawler-adapter.js";
import WayfinderTransitions from "./transitions.js";
import WayfinderFilter from "./filter.js";
import WayfinderSort from "./sort.js";
import WayfinderDedupe from "./dedupe.js";
import { createUI } from "./ui/index.js";
import { createPlaylistManager } from "./playlist.js";
import { initExtension } from "./extension/index.js";
import { initYearColumn } from "./year-column.js";
const WayfinderUI = createUI({
  Core: WayfinderCore,
  Filter: WayfinderFilter,
  Transitions: WayfinderTransitions,
  Sort: WayfinderSort,
  Dedupe: WayfinderDedupe
});
const WayfinderPlaylist = createPlaylistManager(WayfinderUI);
initExtension({
  WayfinderCore,
  WayfinderCrawler,
  WayfinderCrawlerAdapter,
  WayfinderTransitions,
  WayfinderFilter,
  WayfinderSort,
  WayfinderDedupe,
  WayfinderUI,
  WayfinderPlaylist
});
initYearColumn({ WayfinderPlaylist, WayfinderUI });
