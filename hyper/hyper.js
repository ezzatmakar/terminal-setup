"use strict";
// Hyper config: Monokai Pro (Octagon) theme + hyper-devdeck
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

    // ── Theme: Monokai Pro (Filter Octagon), palette from monokai.pro iTerm2 scheme ──
    // Like official Monokai Pro, ANSI blue is the orange accent and bright colors equal normal.
    // Changes for readability: black is dimmed5 #3a3d4b (official = background, invisible),
    // lightBlack lifted #696d77 -> #9197a1 (2.7:1 -> 4.8:1) for autosuggestions/comments.
    foregroundColor: "#eaf2f1",
    backgroundColor: "#282a3a",
    selectionColor: "rgba(83, 87, 99, 0.70)",   // Octagon selection #535763
    borderColor: "#3a3d4b",                      // window, splits, sidebar edges
    cursorColor: "#b2b9bd",
    cursorAccentColor: "#282a3a",
    cursorShape: "BEAM",
    cursorBlink: true,
    colors: {
      black: "#3a3d4b",
      red: "#ff657a",
      green: "#bad761",
      yellow: "#ffd76d",
      blue: "#ff9b5e",
      magenta: "#c39ac9",
      cyan: "#9cd1bb",
      white: "#eaf2f1",
      lightBlack: "#9197a1",
      lightRed: "#ff657a",
      lightGreen: "#bad761",
      lightYellow: "#ffd76d",
      lightBlue: "#ff9b5e",
      lightMagenta: "#c39ac9",
      lightCyan: "#9cd1bb",
      lightWhite: "#ffffff",
    },
    padding: "14px 18px",
    css: "",
    termCSS: "",

    // ── Sidebar (hyper-devdeck) ─────────────────────────────────────────────
    devdeck: {
      sidebarWidth: 240,     // px when expanded
      collapsedWidth: 78,    // px in icon-only mode (toggle from the sidebar footer)
      sidebarColor: "#1e1f2b",   // Octagon dark2: a touch darker than the terminal
      surfaceColor: "#282a3a",   // badges, CPU meter track
      activeColor: "#3a3d4b",    // active tab
      dimColor: "#b2b9bd",     // inactive tabs, footer text
      mutedColor: "#9197a1",   // section label, subtitles, ⌘N badges
      showStats: true,       // CPU load meter in the footer
      showPet: false,        // sidebar GIF/cat box: true to show it
      gifSeconds: 15,        // sidebar GIFs (files in hyper-devdeck/gifs) rotate every N seconds; click for next
      gifHeight: 120,        // every GIF is cropped to this height at the sidebar width
      play: false,           // strip under the terminals: "chase" (cat vs rat), "spider" (spider vs ants), "snake", or false
      // Sidebar tab icons. Key = icon kind: built-in (dir, shell, server, claude, ai, node, php,
      // laravel, git, docker, python, editor, db, brew, ruby, rust, go, java, cloud, monitor, cmd)
      // or a new name. Value = a Nerd Font glyph (nerdfonts.com/cheat-sheet), or
      // { glyph, color, commands }: color is a CSS color or red/green/yellow/magenta/cyan/orange/
      // teal/accent; commands are program names that get this icon (checked before built-ins).
      icons: {
        // git: "\u{f02a2}",
        // node: { glyph: "\u{f0399}", color: "green" },
        // k8s: { glyph: "\u{f10fe}", color: "cyan", commands: ["kubectl", "k9s"] },
      },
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
