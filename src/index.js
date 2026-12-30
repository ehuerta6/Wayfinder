// Wayfinder Spicetify extension entrypoint (bundled to IIFE wayfinder.js via esbuild).
import WayfinderCore from "./core.js";
import WayfinderCrawler from "./crawler.js";
import WayfinderCrawlerAdapter from "./crawler-adapter.js";
import WayfinderTransitions from "./transitions.js";
import WayfinderFilter from "./filter.js";
import { createUI } from "./ui/index.js";
import { createPlaylistManager } from "./playlist.js";
import { initExtension } from "./extension/index.js";
import { initYearColumn } from "./year-column.js";

const WayfinderUI = createUI({
  Core: WayfinderCore,
  Filter: WayfinderFilter,
  Transitions: WayfinderTransitions,
});
const WayfinderPlaylist = createPlaylistManager(WayfinderUI);

initExtension({
  WayfinderCore,
  WayfinderCrawler,
  WayfinderCrawlerAdapter,
  WayfinderTransitions,
  WayfinderFilter,
  WayfinderUI,
  WayfinderPlaylist,
});
initYearColumn({ WayfinderPlaylist, WayfinderUI });
