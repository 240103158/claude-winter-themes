# Claude winter themes

Mods for Claude Code: animated themes and a band above the prompt. They draw in the Claude desktop app's Code tab, and on the phone when you open a Code session from it.

| Mod | What it does | Command |
| --- | --- | --- |
| `winter-den` | A cosy room drawn in glowing dots: a fireplace, a decorated tree, a sleeping cat and snow falling past the window. On at session start. | `/winter-den`, `/winter-den off` |
| `session-band` | Above the prompt: your other sessions (click one to open it beside this one) and your 5-hour and 7-day limits with time to reset. | none |
| `neon-frost` | A synthwave winter night: a striped ice sun, neon snowy peaks, an ice grid rolling toward you. | `/neon-frost` |
| `new-year-night` | A snowy New Year night: a log cottage, decorated trees, Santas and a flying sleigh. | `/new-year-night` |
| `honu-lagoon` | A light aqua lagoon with pixel sea turtles. | `/honu-lagoon` |

Only one theme shows at a time; `winter-den` turns on by itself, the others with their command.

## Install

At the prompt of a terminal session (`claude`):

```
/plugin install winter-den --marketplace OWNER/claude-winter-themes
/plugin install session-band --marketplace OWNER/claude-winter-themes
```

From a shell:

```
claude plugin install winter-den --marketplace OWNER/claude-winter-themes
claude plugin install session-band --marketplace OWNER/claude-winter-themes
```

Answer `y` to add the marketplace, then pick the user scope. Add `neon-frost`, `new-year-night` or `honu-lagoon` the same way.

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `OWNER/claude-winter-themes`, then Add plugin.

Start a new Code session afterwards to see the theme.
