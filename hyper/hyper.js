"use strict";
// Hyper config: Monokai Pro (Spectrum) theme + hyper-devdeck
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

    // ── Theme: Monokai Pro (Filter Spectrum), palette from monokai.pro iTerm2 scheme ──
    // Like official Monokai Pro, ANSI blue is the orange accent and bright colors equal normal.
    // Changes for readability: black is dimmed5 #363537 (official = background, invisible),
    // lightBlack is dimmed2 #8b888f, not #69676c (2.9:1 -> 4.6:1) for autosuggestions/comments.
    foregroundColor: "#f7f1ff",
    backgroundColor: "#222222",
    selectionColor: "rgba(82, 80, 83, 0.75)",   // Spectrum selection #525053
    borderColor: "#363537",                      // window, splits, sidebar edges
    cursorColor: "#bab6c0",
    cursorAccentColor: "#222222",
    cursorShape: "BEAM",
    cursorBlink: true,
    colors: {
      black: "#363537",
      red: "#fc618d",
      green: "#7bd88f",
      yellow: "#fce566",
      blue: "#fd9353",
      magenta: "#948ae3",
      cyan: "#5ad4e6",
      white: "#f7f1ff",
      lightBlack: "#8b888f",
      lightRed: "#fc618d",
      lightGreen: "#7bd88f",
      lightYellow: "#fce566",
      lightBlue: "#fd9353",
      lightMagenta: "#948ae3",
      lightCyan: "#5ad4e6",
      lightWhite: "#ffffff",
    },
    padding: "8px 18px 4px",   // top, sides, bottom
    css: "",
    termCSS: "",

    // ── Sidebar (hyper-devdeck) ─────────────────────────────────────────────
    devdeck: {
      sidebarWidth: 240,     // px when expanded
      collapsedWidth: 78,    // px in icon-only mode (toggle from the sidebar footer)
      sidebarColor: "#191919",   // Spectrum dark1: a touch darker than the terminal
      surfaceColor: "#222222",   // badges, CPU meter track
      activeColor: "#363537",    // active tab
      dimColor: "#bab6c0",     // inactive tabs, footer text
      mutedColor: "#8b888f",   // section label, subtitles, ⌘N badges
      showStats: true,       // CPU load meter in the footer
      showPet: false,        // sidebar GIF/cat box: true to show it
      gifSeconds: 15,        // sidebar GIFs (files in hyper-devdeck/gifs) rotate every N seconds; click for next
      gifHeight: 120,        // every GIF is cropped to this height at the sidebar width
      play: false,           // strip under the terminals: "chase" (cat vs rat), "spider" (spider vs ants), "snake", or false
      terminalClock: "Africa/Cairo",  // clock at the terminal's top right: any time zone name, or false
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
      // Extra themes for the palette button, which sets the theme of one window (new windows
      // use the colors above). Built-in ones are in hyper-devdeck/palettes.js; copy that shape.
      // Colors you leave out come from this file.
      themes: {
        // prod: { label: "Production", backgroundColor: "#2a1215", devdeck: { sidebarColor: "#1f0d10" } },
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
