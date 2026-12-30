# Wayfinder user guide

## Mix a playlist

Right-click a playlist or open its **⋯** menu, then open **Wayfinder**.

- **Mix existing playlist** previews the opening tracks and asks for confirmation before changing the custom order for everyone. You need permission to edit items, including on collaborative playlists. Choose **Custom order** in Spotify to see the result.
- **Create mixed copy** opens a new **Wayfinder — `name`** playlist containing the supported Spotify tracks. It leaves the source alone.
- **Undo last reorder** restores the order before the last successful mix or Year sort. This option appears only on that playlist until you reload Spotify or reorder another playlist. Undo checks the current order and asks for confirmation.

Both modes show a **Before / After** comparison for key compatibility, tempo jumps over 6%, average energy changes and artist repeats. Use **Energy arc** to try Automatic, Journey, Warm-up, Peak time, Cool-down or Chill. Changing the preset reuses the loaded audio data. Confirm the preview to save or press Escape to cancel. A dash means there is insufficient data for that comparison.

Power users can also choose an explicit energy arc preset (`"auto"`, `"journey"`, `"warmup"`, `"peak"`, `"cooldown"`, `"chill"`) from DevTools via `Wayfinder.run(playlistUri, false, { preset: "peak" })`.

Both mix modes need at least three Spotify tracks. Missing audio features are allowed (with a warning if `>30%` fail to load). In-place mixing keeps other identifiable entries in their original slots in the finished order. If Spotify returns incomplete contents or entries without unique IDs, Wayfinder refuses to reorder.

### Tune transitions

After ordering, enable Spotify Mix on a playlist you own and choose **Wayfinder → Tune transitions**. This separate command needs a desktop client that exposes the native Mix editor. It scans Auto pairs through the last song and skips existing custom edits. Suggested changes are preselected. Compare **Hear Auto** and **Hear edit**, adjust both start times, overlap and available presets, then save only the edits you want. Free durations outside the beat grid turn beatmatching off. Spotify limits the maximum overlap.

The scan requests synchronized lyric timing from Spotify. Lines can miss backing vocals or include instrumental gaps. Missing timing leaves manual controls available without an automatic suggestion. Saving affects everyone and can stop partway through. Use **Auto** in Spotify Mix to reset individual transitions. **Undo last reorder** only restores track order.

**For shared playlists**, ask collaborators to pause edits while mixing. Wayfinder checks the order before writing and after each batch. Spotify can still accept a concurrent change between checks. If progress pauses, wait for Spotify to sync and inspect **Custom order**. Open Wayfinder and choose **Resume reorder** or **Restore original order**. These actions require confirmation and an exact match to the last confirmed or pending order. If someone edited the list, review it before starting over. Recovery is in memory for up to five interrupted playlists and ends on reload. It cannot recover a session from an older installation.

## Filter a playlist

Right-click a playlist and open **Wayfinder → Filter playlist**. Choose estimated vibes, use **Load artist genres** to fetch genre tags, or set inclusive ranges for BPM, energy (%) and release year. A song can match any selected vibe and any selected artist genre. All active categories must match. The preview separates matches, exclusions and unclassified entries. Artist tags describe artists and may be missing or inaccurate for individual tracks.

- **New playlist** copies confirmed matches in their original order, including duplicates. Spotify records new dates and attribution on the copy. The source stays untouched.
- **Current playlist** requires edit access. Review the removal list, then confirm. Wayfinder removes only excluded rows by entry ID. Retained rows keep their order, dates and contributors. Episodes, local files and rows missing required data stay in place. Removal affects everyone and **Undo last reorder cannot restore deleted entries**. Spotify may change transitions between new neighbors.

## Seed Crawler

Click the Wayfinder waveform icon in the top bar, select **Discover** and choose **Open seed tray**. Search for artists, songs and playlists. Select multiple results, then type another query. Your picks stay in the tray for this session. Use the settings to change the name, rounds, seed inclusion and **Order result with Wayfinder**. You can also right-click a track, artist or playlist and choose **Wayfinder → Find matching tracks**. Combine sources with **Add to seed tray**. With **Include seed tracks** off, the entire supplied playlist is excluded, even though up to 50 representative songs per playlist guide discovery. An incomplete source read stops the crawl.

Spotify may limit catalog requests. Unavailable lookups can reduce the number of results. The tray keeps your seeds for the current session.

**Tight Mix** needs at least three audio attributes shared with an individual reference and prioritizes variety across artists and albums. **Balanced Vibe** allows broader discovery. **Deep Cuts** gives more weight to less popular tracks. When short, the crawler checks more candidates from underrepresented artists, searches up to two extra rounds and then gradually allows more tracks per artist and album. Similarity thresholds remain in effect. If the result still falls short, you can cancel before creating anything. For a partial Tight result, **Try Balanced** reruns the search with broader criteria and asks again before saving. See the [offline results and limitations](audit-2026-12-13/crawler-update.md). Copies are checked for exact track order and counts before **Order result with Wayfinder** starts. Spotify may leave a partial copy if a write fails. The extension does not delete it.

The preview separates energy arc fit from estimated transition quality. It counts pairs with both tempo and key, pairs with both boundary cues, and tracks with vocal and mixability data. Expand **Review by ear** for proposed handoffs and reasons. Suggested transitions do not change playback settings. Spotify and Spicetify internal interfaces may vary across client versions.

## Sort by release year

Every playlist gets a **Year** column before the duration: the release year Spotify has for each track. Click the **Year** header to sort your playlist by year (oldest first, click again for newest first). Spotify has no year sort for playlists, so this reorders the playlist itself; added dates stay as they were.
