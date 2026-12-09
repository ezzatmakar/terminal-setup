"use strict";
// Hyper config: Bunker theme + hyper-devdeck
// sidebar (~/.hyper_plugins/local/hyper-devdeck). All options: https://hyper.is#cfg
// After editing plugins, press Cmd+Shift+R (View > Reload) to apply; open sessions stay.
module.exports = {
  config: {
    updateChannel: "stable",

    // ── Font ────────────────────────────────────────────────────────────────
    // Nerd Font so prompt + sidebar icons render; Fira Code ligatures enabled.
    fontSize: 13,
    fontFamily: '"FiraCode Nerd Font", "Fira Code", Menlo, monospace',
    uiFontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif',
    fontWeight: "500",      // FiraCode Nerd Font Medium: crisper than Regular on dark bg
    fontWeightBold: "bold",
    lineHeight: 1.25,
    letterSpacing: 0,
    disableLigatures: false,

    // ── Theme: Bunker (Dobri Next -A02-, github.com/dobbbri/bunker) ─────────
    // The VS Code theme has no terminal colors, so ANSI colors come from its syntax palette:
    // red=tags #fb467b, green=strings, yellow=accent/functions, blue=calls, magenta=keywords,
    // cyan=#56d6d6. Bright variants are lighter tints; lightBlack is the comment gray lifted
    // for contrast (#5c6370 is 3.2:1). Theme draws no borders; #18222d (its selection) is used.
    foregroundColor: "#ced5e5",
    backgroundColor: "#0b1015",
    selectionColor: "rgba(151, 167, 200, 0.25)",  // theme status-bar gray
    borderColor: "#18222d",                       // window, splits, sidebar edges
    cursorColor: "#ffd300",                        // Bunker yellow accent
    cursorAccentColor: "#0b1015",
    cursorShape: "BEAM",
    cursorBlink: true,
    colors: {
      black: "#18222d",
      red: "#fb467b",
      green: "#c3e88d",
      yellow: "#ffcc00",
      blue: "#61afef",
      magenta: "#cb6cfe",
      cyan: "#56d6d6",
      white: "#ced5e5",
      lightBlack: "#7f8899",   // autosuggestions/comments: theme comment #5c6370 lifted (3.2:1 -> 5.4:1)
      lightRed: "#ff7a9c",
      lightGreen: "#d6f2ae",
      lightYellow: "#ffe066",
      lightBlue: "#8cc6f5",
      lightMagenta: "#dc9bff",
      lightCyan: "#8ae6e6",
      lightWhite: "#ffffff",
    },
    padding: "14px 18px",
    css: "",
    termCSS: "",

    // ── Sidebar (hyper-devdeck) ─────────────────────────────────────────────
    devdeck: {
      sidebarWidth: 240,     // px when expanded
      collapsedWidth: 78,    // px in icon-only mode (toggle from the sidebar footer)
      sidebarColor: "#080c10",   // Bunker shades: a touch darker than the terminal
      surfaceColor: "#121a22",   // badges, CPU meter track
      activeColor: "#18222d",    // active tab
      dimColor: "#97a7c8",     // inactive tabs, footer text
      mutedColor: "#8290ad",   // section label, subtitles, ⌘N badges
      showStats: true,       // CPU load meter in the footer
      gifSeconds: 15,        // sidebar GIFs (files in hyper-devdeck/gifs) rotate every N seconds; click for next
      gifHeight: 120,        // every GIF is cropped to this height at the sidebar width
      play: "chase",         // strip under the terminals: "chase" (cat vs rat), "spider" (spider vs ants), "snake", or false
    },

    // ── Shell & behaviour ───────────────────────────────────────────────────
    shell: "/bin/zsh",
    shellArgs: ["--login"],
    env: {},
    workingDirectory: "",
    preserveCWD: true,       // new tabs/splits open in the current folder
    bell: false,
    copyOnSelect: false,
    quickEdit: false,
    defaultSSHApp: true,
    macOptionSelectionMode: "vertical",
    webGLRenderer: true,
    webLinksActivationKey: "",
    disableAutoUpdates: false,
    screenReaderMode: false,
    showHamburgerMenu: "",
    showWindowControls: "",
  },

  // npm plugins (none needed; the sidebar is a local plugin)
  plugins: [],

  // ~/.hyper_plugins/local/<name>
  localPlugins: ["hyper-devdeck"],

  keymaps: {},
};
