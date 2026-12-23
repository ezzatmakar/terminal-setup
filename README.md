# terminal-setup

My macOS terminal setup: [Hyper](https://hyper.is) with a Warp-style session sidebar,
[zellij](https://zellij.dev) with a night-violet sidebar and status bar,
a [Starship](https://starship.rs) prompt, a Claude Code status line, and zsh with Oh My Zsh.
Hyper uses the [Monokai Pro](https://monokai.pro/) Filter Spectrum colors; Starship and the status line use **Dracula**; icons come from **FiraCode Nerd Font**.

## What's inside

| Folder | Installs to | What it is |
|---|---|---|
| `hyper/hyper.js` | `~/.hyper.js` | Hyper config: Monokai Pro Spectrum colors, font, sidebar options |
| `hyper/hyper-devdeck/` | `~/.hyper_plugins/local/hyper-devdeck` | Sidebar plugin: one row per tab with an icon for the running command, ⌘1–9 badges, activity dots, git branch, CPU load, split and collapse buttons. Also Shift+Enter for a new line (Claude Code, zsh) and clickable OSC 8 links such as Claude Code's artifact titles (`term.js`). A strip under the terminals (`play.js`) shows a pixel cat chasing a rat, a spider dropping on marching ants, or a snake that plays itself: click it to steer with the arrow keys or WASD, Esc hands the keyboard back. Switch scenes with the cat/spider/snake buttons; set `devdeck: { play: false }` to hide it. Change tab icons and colors, or give new commands their own icon, with `devdeck: { icons: {...} }` (examples in `hyper.js`). A clock for one time zone (`devdeck: { terminalClock: "Africa/Cairo" }`, `false` hides it) sits above the terminal's top right, with a ring that fills over the hour; the sidebar clock shows only when your Mac is in a different zone. The palette button sets the color theme of the current window only; add your own with `devdeck: { themes: {...} }` |
| `starship/starship.toml` | `~/.config/starship.toml` | Two-line prompt: folder, git status, language versions, command duration |
| `claude/statusline.py` | `~/.claude/statusline.py` | Claude Code status line (see below) |
| `zsh/zshrc`, `zsh/zprofile` | `~/.zshrc`, `~/.zprofile` | Oh My Zsh, fast nvm loading, fzf, zoxide, direnv |
| `zellij/config.kdl`, `zellij/layouts/warp.kdl` | `~/.config/zellij/` | [zellij](https://zellij.dev): starts locked so shell and Claude Code keys pass through (⌃G unlocks), top bar from [zjstatus](https://github.com/dj95/zjstatus), sidebar on the left, status bar at the bottom |
| `zellij/sidebar/` | `~/.config/zellij/plugins/sidebar.wasm` | Rust plugin for the sidebar and bottom bar: Sessions panel with a card per tab (app icon, title, folder, running time, status dot), SYSTEM (CPU/RAM/battery bars, a CPU graph and the pet), GIT (branch, last commit, changed files). Rebuild with `cargo build --release` in that folder and copy `target/wasm32-wasip1/release/zellij-sidebar.wasm` to `zellij/plugins/sidebar.wasm` |
| `pet/` | both sidebars | Animated pixel cat under the CPU graph. Edit `pet/sprite.txt` (palette + frames) for Hyper and `pet/sprite-small.txt` for the zellij plugin, which compiles it in; and `python3 pet/build.py` (needs Pillow) makes `hyper/hyper-devdeck/pet.gif` for Hyper. Hide it in Hyper with `devdeck: { showPet: false }`. In Hyper, GIFs dropped into `hyper/hyper-devdeck/gifs/` replace the cat and rotate (see the README there; they're git-ignored) |

### Claude Code status line

```
󰚩 Opus 5.5   xhigh  󰧑 ━╸──────── 15% 149k/1M  󰇁 $6.13        󰔟 5h ━───────── 10%   3:00 PM · 3h27m
 ~/project   main +12 -3                                                    󰃭 7d 18%  󰈸 cache 53m
```

- **Left:** model, effort level, context used (bar, %, tokens), session cost; folder, git branch, lines changed this session.
- **Right:** 5-hour usage limit with reset time and countdown; 7-day limit and how long the prompt cache stays warm.
- Bars turn yellow and then red as they fill. On narrow windows, details drop first and then the right side moves to its own line.
- Parts that Claude Code doesn't report (for example usage limits when you use an API key) are hidden.
- If the right side wraps, raise `RIGHT_MARGIN` at the top of `statusline.py`.

## Install on a new Mac

1. Install [Homebrew](https://brew.sh).
2. Clone and run the installer:

   ```sh
   git clone https://github.com/ezzatmakar/terminal-setup.git ~/terminal-setup
   cd ~/terminal-setup
   ./install.sh
   ```

   It installs Hyper, FiraCode Nerd Font, Starship, fzf, zoxide, direnv, nvm and Oh My Zsh with
   its autosuggestion and syntax-highlighting plugins, then links the config files into place.
   Existing files are kept as `<name>.backup-<date>`.
   If Hyper was open while installing, quit and reopen it once. Until then it won't notice
   edits to the linked `~/.hyper.js`.

3. Open a new terminal, then install Node: `nvm install --lts && nvm alias default node`.
4. Put API keys in `~/.zsh_secrets` (created for you with `chmod 600`). It is loaded by `.zshrc` and never committed.

Options:

```sh
./install.sh hyper claude   # only some parts: hyper, starship, claude, zsh
./install.sh --copy         # copy files instead of symlinking them
./install.sh --skip-deps    # only place config files, install nothing
```

## Updating

Files are symlinked to this repo, so `git pull` updates them. After that:

- **Hyper / sidebar:** open a new window (⌘N). Windows that are already open keep the old sidebar.
  Avoid View › Reload (⌘⇧R): it doesn't load new plugin code, and the next settings or theme change
  then clears the scrollback of that window's tabs. View › Full Reload closes the tabs.
- **Starship, status line:** apply on the next prompt.
- **zsh:** open a new tab, or run `reload`.

Because the files are symlinks, edits you make on any Mac show up in `git status` here. That
includes lines that app installers (Herd, Docker, etc.) append to `~/.zshrc`, so review
before committing.

## Notes for editing the Hyper plugin

- Hyper wraps plugin CSS with `stylis('#hyper', css)`, which puts `#hyper ` in front of every
  selector. A top-level `:root { … }` or `body.x …` rule therefore never matches. Use `& { … }`
  (becomes `#hyper`) and `body.x & …` (becomes `body.x #hyper …`) instead.
- Open windows keep the plugin code they started with, even after ⌘⇧R, so test edits in a new
  window. The main process also caches the plugin's CSS; each window rebuilds it (middleware in
  `themes.js`), so Plugins › Update All Now isn't needed for style changes.
- The installer puts a small loader in `~/.hyper_plugins/local/hyper-devdeck/` instead of a
  symlink. Hyper clears its plugin cache by folder path, and Node caches a symlinked plugin
  under the repo path, so Update All Now would keep running the old code.
- Hyper 3.4 ships Electron 20, whose time-zone data predates some recent DST changes
  (for example Egypt's in 2023). The sidebar clock takes the UTC offset from macOS (`date +%z`)
  to stay correct.
- Hyper 3.4 ships xterm.js 4.19, which ignores OSC 8 links (text with a hidden URL). `term.js`
  records where each one is printed and serves it through a link provider; hover shows the URL.
  Fallback if that ever breaks: `env: { FORCE_HYPERLINK: "0" }` in `hyper.js` makes Claude Code
  print `Title (url)` instead.

## Requirements

macOS with Homebrew (Apple Silicon or Intel), python3 for the status line, git.

## Credits

