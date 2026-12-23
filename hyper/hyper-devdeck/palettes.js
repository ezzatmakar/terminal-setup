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
  bunker: {
    label: 'Bunker',
    foregroundColor: '#ced5e5', backgroundColor: '#0b1015', selectionColor: 'rgba(151, 167, 200, 0.25)',
    borderColor: '#18222d', cursorColor: '#ffd300', cursorAccentColor: '#0b1015',
    colors: {
      black: '#18222d', red: '#fb467b', green: '#c3e88d', yellow: '#ffcc00',
      blue: '#61afef', magenta: '#cb6cfe', cyan: '#56d6d6', white: '#ced5e5',
      lightBlack: '#7f8899', lightRed: '#ff7a9c', lightGreen: '#d6f2ae', lightYellow: '#ffe066',
      lightBlue: '#8cc6f5', lightMagenta: '#dc9bff', lightCyan: '#8ae6e6', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#080c10', surfaceColor: '#121a22', activeColor: '#18222d', dimColor: '#97a7c8', mutedColor: '#8290ad' },
  },
  // getomni/visual-studio-code, with a real red (official ANSI red is pink), a visible
  // black and a lighter gray for autosuggestions.
  omni: {
    label: 'Omni',
    foregroundColor: '#e1e1e6', backgroundColor: '#191622', selectionColor: 'rgba(90, 75, 129, 0.45)',
    borderColor: '#2a2438', cursorColor: '#e1e1e6', cursorAccentColor: '#191622',
    colors: {
      black: '#2a2438', red: '#e96379', green: '#67e480', yellow: '#e7de79',
      blue: '#78d1e1', magenta: '#988bc7', cyan: '#a1efe4', white: '#e1e1e6',
      lightBlack: '#8a8cab', lightRed: '#ed4556', lightGreen: '#00f769', lightYellow: '#e7de79',
      lightBlue: '#78d1e1', lightMagenta: '#988bc7', lightCyan: '#a4ffff', lightWhite: '#f7f7fb',
    },
    devdeck: { sidebarColor: '#13111b', surfaceColor: '#201b2d', activeColor: '#2a2438', dimColor: '#b4b1c6', mutedColor: '#8a8cab' },
  },
  dracula: {
    label: 'Dracula',
    foregroundColor: '#f8f8f2', backgroundColor: '#282a36', selectionColor: 'rgba(189, 147, 249, 0.30)',
    borderColor: '#44475a', cursorColor: '#ff79c6', cursorAccentColor: '#282a36',
    colors: {
      black: '#21222c', red: '#ff6e6e', green: '#50fa7b', yellow: '#f1fa8c',
      blue: '#bd93f9', magenta: '#ff79c6', cyan: '#8be9fd', white: '#f8f8f2',
      lightBlack: '#8995bb', lightRed: '#ff8a8a', lightGreen: '#69ff94', lightYellow: '#ffffa5',
      lightBlue: '#d6acff', lightMagenta: '#ff92df', lightCyan: '#a4ffff', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#21222c', surfaceColor: '#282a36', activeColor: '#343746', dimColor: '#a9b1cd', mutedColor: '#8995bb' },
  },

  // From terminalthemes.com/themes?tone=dark&tags=neon. Text the site has too dark to read
  // on its background is lightened (3:1 colors, 4.5:1 foreground and gray); selection and
  // sidebar shades are derived, since Hyper can't recolor selected text.
  'scarlet-protocol': {
    label: 'Cyberpunk Scarlet Protocol',
    foregroundColor: '#e83163', backgroundColor: '#101116', selectionColor: 'rgba(118, 255, 159, 0.30)',
    borderColor: '#2e232a', cursorColor: '#76ff9f', cursorAccentColor: '#101116',
    colors: {
      black: '#2e232a', red: '#ff0051', green: '#01dc84', yellow: '#faf945',
      blue: '#0271b6', magenta: '#c930c7', cyan: '#00c5c7', white: '#c7c7c7',
      lightBlack: '#7e7e7e', lightRed: '#ff6e67', lightGreen: '#60fa68', lightYellow: '#fffc67',
      lightBlue: '#6871ff', lightMagenta: '#bd35ec', lightCyan: '#60fdff', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#0c0c10', surfaceColor: '#1d181f', activeColor: '#2e232a', dimColor: '#dc6788', mutedColor: '#7e7e7e' },
  },
  cyberpunk: {
    label: 'Cyberpunk',
    foregroundColor: '#e5e5e5', backgroundColor: '#332a57', selectionColor: 'rgba(33, 246, 188, 0.30)',
    borderColor: '#4c446b', cursorColor: '#21f6bc', cursorAccentColor: '#332a57',
    colors: {
      black: '#000000', red: '#ff7092', green: '#00fbac', yellow: '#fffa6a',
      blue: '#00bfff', magenta: '#df95ff', cyan: '#86cbfe', white: '#ffffff',
      lightBlack: '#9a9a9a', lightRed: '#ff8aa4', lightGreen: '#21f6bc', lightYellow: '#fff787',
      lightBlue: '#1bccfd', lightMagenta: '#e6aefe', lightCyan: '#99d6fc', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#251e3f', surfaceColor: '#3e3560', activeColor: '#4c446b', dimColor: '#c1c0c9', mutedColor: '#9a9a9a' },
  },
  'cyberpunk-icy': {
    label: 'Cyberpunk Icy',
    foregroundColor: '#d4b3f7', backgroundColor: '#0a0a0f', selectionColor: 'rgba(0, 255, 255, 0.30)',
    borderColor: '#27252e', cursorColor: '#00ffff', cursorAccentColor: '#0a0a0f',
    colors: {
      black: '#27252e', red: '#ff0055', green: '#00ff9f', yellow: '#fffc00',
      blue: '#7b2fff', magenta: '#ff00ff', cyan: '#00ffff', white: '#d4b3f7',
      lightBlack: '#7676a6', lightRed: '#ff3377', lightGreen: '#33ffb2', lightYellow: '#fffe33',
      lightBlue: '#9955ff', lightMagenta: '#ff55ff', lightCyan: '#55ffff', lightWhite: '#ffffff',
    },
    devdeck: { sidebarColor: '#07070b', surfaceColor: '#16151c', activeColor: '#27252e', dimColor: '#ac91c9', mutedColor: '#7676a6' },
  },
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
    foregroundColor: '#a5b6d4', backgroundColor: '#23283d', selectionColor: 'rgba(165, 182, 212, 0.30)',
    borderColor: '#3a3f53', cursorColor: '#a5b6d4', cursorAccentColor: '#23283d',
    colors: {
      black: '#3a3f53', red: '#ff6c8d', green: '#00ffc3', yellow: '#ffebb1',
      blue: '#77abff', magenta: '#daa4f4', cyan: '#00e5ff', white: '#7187b7',
      lightBlack: '#8190bc', lightRed: '#ff6c8d', lightGreen: '#00ffc3', lightYellow: '#ffebb1',
      lightBlue: '#77abff', lightMagenta: '#daa4f4', lightCyan: '#00e5ff', lightWhite: '#c3cde2',
    },
    devdeck: { sidebarColor: '#191d2c', surfaceColor: '#2d3247', activeColor: '#3a3f53', dimColor: '#9facc3', mutedColor: '#8190bc' },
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
    foregroundColor: '#8ff586', backgroundColor: '#142838', selectionColor: 'rgba(196, 32, 111, 0.30)',
    borderColor: '#2b434a', cursorColor: '#c4206f', cursorAccentColor: '#142838',
    colors: {
      black: '#2b434a', red: '#ff2320', green: '#3ba5ff', yellow: '#e9e75c',
      blue: '#8ff586', magenta: '#aa31dd', cyan: '#8ff586', white: '#ba46b2',
      lightBlack: '#fff688', lightRed: '#d4312e', lightGreen: '#8ff586', lightYellow: '#e9f06d',
      lightBlue: '#3c7dd2', lightMagenta: '#a145ca', lightCyan: '#6cbc67', lightWhite: '#8ff586',
    },
    devdeck: { sidebarColor: '#0e1d28', surfaceColor: '#1e3440', activeColor: '#2b434a', dimColor: '#76cc76', mutedColor: '#fff688' },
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
  'hax0r-gr33n': {
    label: 'Hax0r Gr33n',
    foregroundColor: '#16b10e', backgroundColor: '#020f01', selectionColor: 'rgba(21, 208, 13, 0.30)',
    borderColor: '#142912', cursorColor: '#15d00d', cursorAccentColor: '#020f01',
    colors: {
      black: '#142912', red: '#15d00d', green: '#15d00d', yellow: '#15d00d',
      blue: '#15d00d', magenta: '#15d00d', cyan: '#15d00d', white: '#fafafa',
      lightBlack: '#5d847b', lightRed: '#19e20e', lightGreen: '#19e20e', lightYellow: '#19e20e',
      lightBlue: '#19e20e', lightMagenta: '#19e20e', lightCyan: '#19e20e', lightWhite: '#fefefe',
    },
    devdeck: { sidebarColor: '#010b01', surfaceColor: '#091a08', activeColor: '#142912', dimColor: '#14a20c', mutedColor: '#5d847b' },
  },
  'hax0r-r3d': {
    label: 'Hax0r R3d',
    foregroundColor: '#ed1e1e', backgroundColor: '#200101', selectionColor: 'rgba(176, 13, 13, 0.30)',
    borderColor: '#3c1313', cursorColor: '#b00d0d', cursorAccentColor: '#200101',
    colors: {
      black: '#3c1313', red: '#bc0e0e', green: '#bc0e0e', yellow: '#bc0e0e',
      blue: '#bc0e0e', magenta: '#bc0e0e', cyan: '#bc0e0e', white: '#fafafa',
      lightBlack: '#957373', lightRed: '#ff1111', lightGreen: '#ff1010', lightYellow: '#ff1010',
      lightBlue: '#ff1010', lightMagenta: '#ff1010', lightCyan: '#ff1010', lightWhite: '#fefefe',
    },
    devdeck: { sidebarColor: '#170101', surfaceColor: '#2c0909', activeColor: '#3c1313', dimColor: '#ea5353', mutedColor: '#957373' },
  },
};
