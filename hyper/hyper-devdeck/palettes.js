'use strict';
// Built-in themes for the palette button (themes.js), in the order the picker shows them.
module.exports = {
  spectrum: {
    label: 'Monokai Spectrum',
    foregroundColor: '#f7f1ff', backgroundColor: '#222222', selectionColor: 'rgba(82, 80, 83, 0.75)',
    borderColor: '#363537', cursorColor: '#bab6c0', cursorAccentColor: '#222222',
    colors: {
      black: '#363537', red: '#fc618d', green: '#7bd88f', yellow: '#fce566',
      blue: '#fd9353', magenta: '#948ae3', cyan: '#5ad4e6', white: '#f7f1ff',
      lightBlack: '#8b888f', lightRed: '#fc618d', lightGreen: '#7bd88f', lightYellow: '#fce566',
      lightBlue: '#fd9353', lightMagenta: '#948ae3', lightCyan: '#5ad4e6', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#191919', surfaceColor: '#222222', activeColor: '#363537', dimColor: '#bab6c0', mutedColor: '#8b888f' },
  },
  octagon: {
    label: 'Monokai Octagon',
    foregroundColor: '#eaf2f1', backgroundColor: '#282a3a', selectionColor: 'rgba(83, 87, 99, 0.70)',
    borderColor: '#3a3d4b', cursorColor: '#b2b9bd', cursorAccentColor: '#282a3a',
    colors: {
      black: '#3a3d4b', red: '#ff657a', green: '#bad761', yellow: '#ffd76d',
      blue: '#ff9b5e', magenta: '#c39ac9', cyan: '#9cd1bb', white: '#eaf2f1',
      lightBlack: '#9197a1', lightRed: '#ff657a', lightGreen: '#bad761', lightYellow: '#ffd76d',
      lightBlue: '#ff9b5e', lightMagenta: '#c39ac9', lightCyan: '#9cd1bb', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#1e1f2b', surfaceColor: '#282a3a', activeColor: '#3a3d4b', dimColor: '#b2b9bd', mutedColor: '#9197a1' },
  },

  // From terminalthemes.com/themes?tone=dark&tags=neon. Text the site has too dark to read
  // on its background is lightened (3:1 colors, 4.5:1 foreground and gray); selection and
  // sidebar shades are derived, since Hyper can't recolor selected text.
  // Electron is darker and more saturated than on the site;
  // Cobalt Neon uses green only for ANSI green, not for text and blue.
  'blade-runner': {
    label: 'Blade Runner',
    foregroundColor: '#e8eef5', backgroundColor: '#141a28', selectionColor: 'rgba(255, 40, 112, 0.30)',
    borderColor: '#313743', cursorColor: '#ff2870', cursorAccentColor: '#141a28',
    colors: {
      black: '#3b4658', red: '#f2245c', green: '#34ba9a', yellow: '#ffd088',
      blue: '#3878d0', magenta: '#ff2870', cyan: '#1db6bd', white: '#e8eef5',
      lightBlack: '#7c858f', lightRed: '#ff876d', lightGreen: '#72e7cc', lightYellow: '#fef998',
      lightBlue: '#62c8ff', lightMagenta: '#ff83a8', lightCyan: '#84f9fc', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#0e131d', surfaceColor: '#202634', activeColor: '#313743', dimColor: '#bec4cc', mutedColor: '#7c858f' },
  },
  'electron-highlighter': {
    label: 'Electron Highlighter',
    foregroundColor: '#d3e0fa', backgroundColor: '#141829', selectionColor: 'rgba(165, 182, 212, 0.30)',
    borderColor: '#303755', cursorColor: '#d3e0fa', cursorAccentColor: '#141829',
    colors: {
      black: '#303755', red: '#ff4773', green: '#00ffbf', yellow: '#ffdb70',
      blue: '#4a90ff', magenta: '#d27aff', cyan: '#00e1ff', white: '#d3e0fa',
      lightBlack: '#8f9fce', lightRed: '#ff7d9b', lightGreen: '#66ffd9', lightYellow: '#ffe9a3',
      lightBlue: '#85b5ff', lightMagenta: '#e3abff', lightCyan: '#7af0ff', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#0e111e', surfaceColor: '#1d2238', activeColor: '#303755', dimColor: '#b9c7e6', mutedColor: '#8f9fce' },
  },
  'emerald-synth': {
    label: 'Emerald Synth',
    foregroundColor: '#00ffcc', backgroundColor: '#0d0221', selectionColor: 'rgba(255, 121, 198, 0.30)',
    borderColor: '#1c233b', cursorColor: '#ff79c6', cursorAccentColor: '#0d0221',
    colors: {
      black: '#1c233b', red: '#ff2a6d', green: '#00e67e', yellow: '#ffcc66',
      blue: '#8b9cf7', magenta: '#ff79c6', cyan: '#4dd0e1', white: '#f0e6ff',
      lightBlack: '#8771a4', lightRed: '#ff5c8a', lightGreen: '#40ffdd', lightYellow: '#ffe099',
      lightBlue: '#b0b8fc', lightMagenta: '#ff9ed0', lightCyan: '#7ee0ec', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#090118', surfaceColor: '#13102c', activeColor: '#1c233b', dimColor: '#03ccaa', mutedColor: '#8771a4' },
  },
  'cobalt-neon': {
    label: 'Cobalt Neon',
    foregroundColor: '#e3eef5', backgroundColor: '#142838', selectionColor: 'rgba(196, 32, 111, 0.40)',
    borderColor: '#2b434a', cursorColor: '#ff2e93', cursorAccentColor: '#142838',
    colors: {
      black: '#2b434a', red: '#ff5f5c', green: '#8ff586', yellow: '#e9e75c',
      blue: '#4aa8ff', magenta: '#d05cff', cyan: '#3fe0e8', white: '#d5e3ec',
      lightBlack: '#88a5b7', lightRed: '#ff8f8d', lightGreen: '#b4faad', lightYellow: '#f4f28c',
      lightBlue: '#80c3ff', lightMagenta: '#e08fff', lightCyan: '#7ff0f5', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#0e1d28', surfaceColor: '#1e3440', activeColor: '#2b434a', dimColor: '#b3c7d4', mutedColor: '#88a5b7' },
  },
  clu: {
    label: 'CLU',
    foregroundColor: '#fdd48d', backgroundColor: '#000d15', selectionColor: 'rgba(0, 181, 228, 0.30)',
    borderColor: '#212a2c', cursorColor: '#00b5e4', cursorAccentColor: '#000d15',
    colors: {
      black: '#212a2c', red: '#f60004', green: '#00b5e4', yellow: '#ffff0f',
      blue: '#e96700', magenta: '#e96700', cyan: '#ffffff', white: '#00b5e4',
      lightBlack: '#b26666', lightRed: '#f60004', lightGreen: '#ffffff', lightYellow: '#ffffff',
      lightBlue: '#00b5e4', lightMagenta: '#f60004', lightCyan: '#f60004', lightWhite: '#e96700',
    },
    devdeck: { sidebarColor: '#00090f', surfaceColor: '#0e191f', activeColor: '#212a2c', dimColor: '#caac75', mutedColor: '#b26666' },
  },

  // From github.com/mbadolato/iTerm2-Color-Schemes. Colors under 4.5:1 on the background are
  // lightened; selection and sidebar shades are derived.
  outrun: {
    label: 'Outrun Electric',
    foregroundColor: '#f2f3f7', backgroundColor: '#0c0a20', selectionColor: 'rgba(30, 168, 252, 0.30)',
    borderColor: '#2f2d40', cursorColor: '#ff2afc', cursorAccentColor: '#0c0a20',
    colors: {
      black: '#2f2d40', red: '#e82c4f', green: '#a7da1e', yellow: '#ffd400',
      blue: '#1ea8fc', magenta: '#ff2afc', cyan: '#42c6ff', white: '#f2f3f7',
      lightBlack: '#8797b1', lightRed: '#ef6d85', lightGreen: '#c6e76d', lightYellow: '#ffe359',
      lightBlue: '#6dc6fd', lightMagenta: '#df85ff', lightCyan: '#84daff', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#090717', surfaceColor: '#1a182d', activeColor: '#2f2d40', dimColor: '#c4c4cc', mutedColor: '#8797b1' },
  },
  synthwave84: {
    label: "SynthWave '84",
    foregroundColor: '#f0eff1', backgroundColor: '#2a2139', selectionColor: 'rgba(129, 138, 190, 0.30)',
    borderColor: '#484055', cursorColor: '#72f1b8', cursorAccentColor: '#2a2139',
    colors: {
      black: '#484055', red: '#f97e72', green: '#72f1b8', yellow: '#fede5d',
      blue: '#818abe', magenta: '#c792ea', cyan: '#f772e0', white: '#fefefe',
      lightBlack: '#a9aed1', lightRed: '#f88414', lightGreen: '#72f1b8', lightYellow: '#fff951',
      lightBlue: '#36f9f6', lightMagenta: '#e1acff', lightCyan: '#f937b2', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#1e1829', surfaceColor: '#362d44', activeColor: '#484055', dimColor: '#c8c6cc', mutedColor: '#a9aed1' },
  },
  'tokyo-night': {
    label: 'Tokyo Night',
    foregroundColor: '#c0caf5', backgroundColor: '#1a1b26', selectionColor: 'rgba(122, 162, 247, 0.30)',
    borderColor: '#333545', cursorColor: '#c0caf5', cursorAccentColor: '#1a1b26',
    colors: {
      black: '#333545', red: '#f7768e', green: '#9ece6a', yellow: '#e0af68',
      blue: '#7aa2f7', magenta: '#bb9af7', cyan: '#7dcfff', white: '#a9b1d6',
      lightBlack: '#9ca0b0', lightRed: '#ff899d', lightGreen: '#9fe044', lightYellow: '#faba4a',
      lightBlue: '#8db0ff', lightMagenta: '#c7a9ff', lightCyan: '#a4daff', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#13131b', surfaceColor: '#242632', activeColor: '#333545', dimColor: '#9fa7cc', mutedColor: '#9ca0b0' },
  },
  'night-owl': {
    label: 'Night Owl',
    foregroundColor: '#d6deeb', backgroundColor: '#011627', selectionColor: 'rgba(130, 170, 255, 0.30)',
    borderColor: '#213444', cursorColor: '#7e57c2', cursorAccentColor: '#011627',
    colors: {
      black: '#213444', red: '#ef5350', green: '#22da6e', yellow: '#addb67',
      blue: '#82aaff', magenta: '#c792ea', cyan: '#21c7a8', white: '#ffffff',
      lightBlack: '#9a9a9a', lightRed: '#ef5350', lightGreen: '#22da6e', lightYellow: '#ffeb95',
      lightBlue: '#82aaff', lightMagenta: '#c792ea', lightCyan: '#7fdbca', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#01101c', surfaceColor: '#0e2233', activeColor: '#213444', dimColor: '#abb6c4', mutedColor: '#9a9a9a' },
  },
  'shades-of-purple': {
    label: 'Shades of Purple',
    foregroundColor: '#ffffff', backgroundColor: '#1e1d40', selectionColor: 'rgba(141, 112, 255, 0.30)',
    borderColor: '#403f5d', cursorColor: '#fad000', cursorAccentColor: '#1e1d40',
    colors: {
      black: '#403f5d', red: '#e65972', green: '#3ad900', yellow: '#ffe700',
      blue: '#8d70ff', magenta: '#ff3073', cyan: '#00c5c7', white: '#c7c7c7',
      lightBlack: '#b0b0b0', lightRed: '#fa4437', lightGreen: '#43d426', lightYellow: '#f1d000',
      lightBlue: '#717aff', lightMagenta: '#ff77ff', lightCyan: '#79e8fb', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#16152e', surfaceColor: '#2c2b4b', activeColor: '#403f5d', dimColor: '#d2d2d9', mutedColor: '#b0b0b0' },
  },
  snazzy: {
    label: 'Snazzy',
    foregroundColor: '#ebece6', backgroundColor: '#1e1f29', selectionColor: 'rgba(73, 186, 255, 0.30)',
    borderColor: '#3d3e45', cursorColor: '#e4e4e4', cursorAccentColor: '#1e1f29',
    colors: {
      black: '#3d3e45', red: '#fc4346', green: '#50fb7c', yellow: '#f0fb8c',
      blue: '#49baff', magenta: '#fc4cb4', cyan: '#8be9fe', white: '#ededec',
      lightBlack: '#aaaaaa', lightRed: '#fc4346', lightGreen: '#50fb7c', lightYellow: '#f0fb8c',
      lightBlue: '#49baff', lightMagenta: '#fc4cb4', lightCyan: '#8be9fe', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#16161e', surfaceColor: '#2a2b34', activeColor: '#3d3e45', dimColor: '#c2c3c0', mutedColor: '#aaaaaa' },
  },
  aura: {
    label: 'Aura',
    foregroundColor: '#edecee', backgroundColor: '#15141b', selectionColor: 'rgba(162, 119, 255, 0.30)',
    borderColor: '#35343b', cursorColor: '#a277ff', cursorAccentColor: '#15141b',
    colors: {
      black: '#35343b', red: '#ff6767', green: '#61ffca', yellow: '#ffca85',
      blue: '#a277ff', magenta: '#a277ff', cyan: '#61ffca', white: '#edecee',
      lightBlack: '#9f9f9f', lightRed: '#ffca85', lightGreen: '#a277ff', lightYellow: '#ffca85',
      lightBlue: '#a277ff', lightMagenta: '#a277ff', lightCyan: '#61ffca', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#0f0e13', surfaceColor: '#222128', activeColor: '#35343b', dimColor: '#c2c1c4', mutedColor: '#9f9f9f' },
  },
  cobalt2: {
    label: 'Cobalt2',
    foregroundColor: '#ffffff', backgroundColor: '#132738', selectionColor: 'rgba(86, 141, 223, 0.30)',
    borderColor: '#364756', cursorColor: '#f0cc09', cursorAccentColor: '#132738',
    colors: {
      black: '#364756', red: '#ff4747', green: '#38de21', yellow: '#ffe50a',
      blue: '#568ddf', magenta: '#ff3d84', cyan: '#00bbbb', white: '#bbbbbb',
      lightBlack: '#b4b4b4', lightRed: '#f75158', lightGreen: '#3bd01d', lightYellow: '#edc809',
      lightBlue: '#7e7eff', lightMagenta: '#ff55ff', lightCyan: '#6ae3fa', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#0e1c28', surfaceColor: '#213444', activeColor: '#364756', dimColor: '#d0d4d7', mutedColor: '#b4b4b4' },
  },
  'ayu-dark': {
    label: 'Ayu Dark',
    foregroundColor: '#bfbdb6', backgroundColor: '#0b0e14', selectionColor: 'rgba(83, 189, 250, 0.30)',
    borderColor: '#26282c', cursorColor: '#e6b450', cursorAccentColor: '#0b0e14',
    colors: {
      black: '#26282c', red: '#ea6c73', green: '#7fd962', yellow: '#f9af4f',
      blue: '#53bdfa', magenta: '#cda1fa', cyan: '#90e1c6', white: '#c7c7c7',
      lightBlack: '#8f8f8f', lightRed: '#f07178', lightGreen: '#aad94c', lightYellow: '#ffb454',
      lightBlue: '#59c2ff', lightMagenta: '#d2a6ff', lightCyan: '#95e6cb', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#080a0e', surfaceColor: '#16191e', activeColor: '#26282c', dimColor: '#9b9a96', mutedColor: '#8f8f8f' },
  },
  'github-hc': {
    label: 'GitHub Dark High Contrast',
    foregroundColor: '#ffffff', backgroundColor: '#010409', selectionColor: 'rgba(113, 183, 255, 0.30)',
    borderColor: '#272a2e', cursorColor: '#71b7ff', cursorAccentColor: '#010409',
    colors: {
      black: '#272a2e', red: '#ff9492', green: '#28d751', yellow: '#f0b72f',
      blue: '#71b7ff', magenta: '#cb9eff', cyan: '#39c5cf', white: '#f0f6fc',
      lightBlack: '#9ea7b3', lightRed: '#ffb1af', lightGreen: '#4ae168', lightYellow: '#f7c843',
      lightBlue: '#91cbff', lightMagenta: '#dbb7ff', lightCyan: '#56d4dd', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#010306', surfaceColor: '#101318', activeColor: '#272a2e', dimColor: '#cccdce', mutedColor: '#9ea7b3' },
  },
};
