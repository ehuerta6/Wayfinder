# Discover music

A seed is a track, artist or playlist that tells Wayfinder where to start looking. The Seed Crawler follows connections between artists, releases and credits to find tracks for a new playlist.

## Choose your starting points

1. Click the waveform in Spotify’s top bar and select **Discover → Open seed tray**.
2. Search for a song, artist or playlist. Select a result, then search again to add another. The tray keeps your picks for this session.
3. To add something while browsing Spotify, right-click it and choose **Wayfinder → Add to seed tray**. **Find matching tracks** opens the search with the selection included.

## Choose a mode

| Mode | How it picks tracks |
| --- | --- |
| **Tight Mix** | Looks for close matches and requires at least three audio attributes in common with one reference track. |
| **Balanced Vibe** | Allows a wider range of sounds and can use artist connections when audio data is sparse. |
| **Deep Cuts** | Gives less popular tracks more weight. |

Set **Target tracks** to 30, 50, 75, 100 or 150. Open **Advanced options** to name the playlist, set the search depth from one to four rounds or change these defaults.

- **Include seed tracks** is on. Turn it off to exclude the seed songs. For a playlist seed, Wayfinder samples up to 50 songs to guide the search but excludes the entire playlist when this option is off. If it can’t read the whole source, the search stops.
- **Order result with Wayfinder** is on. After checking that Spotify saved every track in the requested order, Wayfinder [mixes the new playlist](mixing.md) if it has at least three tracks.

## Start the search

**Find matching tracks** starts the search. If Wayfinder reaches the target, it creates the playlist without a second prompt. If no new tracks qualify, try a different seed or a broader mode.

Spotify can limit catalog requests. When results run short, Wayfinder looks for more tracks from underrepresented artists and may search up to two extra rounds. It then allows more repeats from the same artist or album while keeping the similarity requirements.

If the search still falls short, review the count and choose whether to create the smaller playlist or cancel. For a partial Tight Mix, **Try Balanced** searches again. You’ll see the count before saving, and you keep the original results if the retry finds no more tracks.

If Spotify stops accepting writes, check the new playlist in **Custom order** before trying again. Wayfinder leaves partial copies in your library.

[User guide](guide.md) · [How discovery works](how-it-works.md#discovery) · [Offline evaluation](audit-2026-12-13/crawler-update.md)
