# Filter a playlist

Right-click a playlist and choose **Wayfinder → Filter playlist**. Set rules for the tracks you want to keep. For example, choose a minimum year of 2000 and a BPM range of 110 to 125 to find songs released since 2000 within that tempo range. Both endpoints count.

You can also set an energy range in percent, select estimated vibes or click **Load artist genres**. Genre tags describe artists and may be missing or inaccurate for a particular song.

A track has to match every active category. Within a category, any selected vibe or genre counts. If a required value is missing, Wayfinder marks the entry as unclassified, even if another value falls outside your range.

## Review the result

Choose a destination and click **Review**. To change the rules, select **Back**. To leave without saving, select **Back** and then **Cancel**.

| Destination | What happens when you confirm |
| --- | --- |
| **New playlist** | **Create copy** copies only confirmed matches, in their original order, including duplicates. Spotify assigns new dates and attribution. The original stays intact. |
| **Current playlist** | **Remove** deletes the listed entries for everyone. You need edit access. The remaining entries keep their relative order, dates and contributors. |

Episodes, local files and unclassified tracks stay on the original playlist. Wayfinder targets individual playlist entries by ID, so two copies of a song have distinct identities.

**Undo last reorder cannot restore removed tracks.** Spotify may change transitions between songs that become neighbors after removal. If you might want the full list later, choose **New playlist**.

[User guide](guide.md) · [Sort by release year](mixing.md#sort-by-release-year)

## Advanced Filters

Open **Order → Advanced Filters** or use the Wayfinder playlist menu.

- **Genre Filter** uses artist tags. Left-click to include a genre and right-click to exclude it.
- **Vibe Filter** offers nine estimated moods. Select several in **Grid** or set relative weights and an optional track limit in **Mixer**. Broad, Balanced and Strict use minimum match scores of 40%, 60% and 80%. Missing energy or valence leaves a track unclassified. Review the result in **Tracklist**.
- **Custom Filter** combines keywords, versions, release types, language, library status, dates, audio ranges and Camelot keys. Load stats to check likes and followed artists. Save keyword groups locally or paste a playlist link to exclude its tracks. Use **×** in **Tracklist** to exclude a single occurrence. Click artwork to play a track in Spotify.

Queue and copy actions use confirmed matches. **Modify Current** lists the entries you would permanently remove. Cancel to leave the playlist unchanged. If you chose a sort, Wayfinder verifies removals before reordering the remaining matches. If sorting stops, the removals still stand. Check Spotify’s Custom order before retrying.
