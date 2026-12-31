import { element } from "./dom.js";

export function trackArt(track, play) {
  const art = element(track.albumImage ? "img" : "div", "", "wf-st-art");
  if (track.albumImage) {
    art.src = track.albumImage;
    art.alt = "";
    art.loading = "lazy";
  }
  if (!play || track.unavailable) return art;
  const button = element("button", "", "wf-art-play");
  button.type = "button";
  button.title = "Play " + (track.title || "track") + " in Spotify";
  button.setAttribute("aria-label", button.title);
  button.append(art, element("span", "▶"));
  button.onclick = () => play(track.uri);
  return button;
}
