# Mix a playlist

Choose a playlist with at least three supported Spotify tracks. Open its **⋯** menu and select **Wayfinder**.

| Action | What changes |
| --- | --- |
| **Create mixed copy** | Creates and opens `Wayfinder — <name>` with the supported tracks. You can use this even if you can’t edit the source. |
| **Mix existing playlist** | Changes the order for everyone. You need edit access. Episodes, local files and other unsupported entries keep their original slots. |

You can also open Wayfinder’s **Order** tab. The in-place option there is called **Order this playlist**. If others can edit the playlist, ask them to pause changes until the update finishes.

## Preview the order

1. Check the opening three tracks and compare **Before** and **After**. The table shows key compatibility, tempo jumps over 6% after half-time or double-time adjustments, average energy changes and repeated artists.
2. Choose an **Energy arc**. Try Automatic, Journey, Warm-up, Peak time, Cool-down or Chill. For a playlist with different styles, try **Group by vibe**. Wayfinder reuses the loaded audio data while it recalculates.
3. Expand **Review by ear** when it appears to see which transitions deserve a listen and why. The suggestions leave Spotify’s playback settings unchanged.
4. Choose **Create copy** or **Apply mix** to save, or press Escape to cancel. Select **Custom order** in Spotify to see the result.

**Energy arc fit** measures how closely the sequence follows the selected energy curve. **Transition estimate** rates how well neighboring tracks might work together. Check how many pairs have tempo, key and cue data, and how many tracks have vocal and mixability data. A dash means Wayfinder lacks enough information for that comparison.

Missing audio features don’t block a mix. For five or more unique tracks, Wayfinder warns you when over 30% of the audio feature lookups fail. Wayfinder blocks an in-place reorder if the playlist is incomplete or if any entry ID is missing or duplicated.

## Sort by release year

The **Year** column before duration shows Spotify’s release year for each entry. Click the header and confirm to save oldest first. Click again and confirm for newest first. Entries without a year come last in either direction. Tracks from the same year retain their relative order.

Sorting changes the playlist for everyone and requires edit access. It preserves the dates when tracks were added.

## Undo or recover an order

**After a completed reorder**, choose **Wayfinder → Undo last reorder** on that playlist. Wayfinder checks the current order before asking for confirmation. It remembers only the latest successful reorder for the current Spotify session. Closing Spotify clears the undo record. Undo cannot restore deleted tracks or transition edits.

**If a reorder pauses**, keep Spotify open. Wait for it to sync, check **Custom order**, then open the playlist’s **Wayfinder** menu.

- **Resume reorder** continues the interrupted operation.
- **Restore original order** returns to the order from before the interruption.

Both actions require confirmation. Wayfinder checks the order before writing and after each batch, but another edit can still arrive between checks. Recovery requires an exact match to the last confirmed or pending order. If someone changed the playlist, review it before starting over.

Wayfinder keeps recovery information for up to five interrupted playlists in local storage for 24 hours, so it survives a Spotify reload. Clearing browser storage or replacing the profile clears it.

[User guide](guide.md) · [Tune transitions](transitions.md) · [How mixing works](how-it-works.md)
