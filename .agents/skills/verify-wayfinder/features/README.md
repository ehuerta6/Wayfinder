# Feature map

Use the desktop doctor in ../SKILL.md first. These checks stop before playlist writes.

| Change | Desktop journey | Offline coverage |
| --- | --- | --- |
| Search, hub, crawler | [Discover](discover.md) | `bun test tests/crawler*.test.js tests/playlist.test.js` |
| Ordering, copy, recovery | [Mix](mix.md) | `bun test tests/core*.test.js tests/playlist.test.js` |
| Filter rules, entry identity | [Filter](filter.md) | `bun test tests/filter.test.js tests/playlist.test.js` |

For transition saves use tests/transitions.test.js and the Tune section in docs/guide.md. Never infer successful live writes from preview tests.
