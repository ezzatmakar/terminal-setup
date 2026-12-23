'use strict';
// Per-window color themes for hyper-devdeck, picked with the palette button in the sidebar.
//
// Hyper's config is shared by every window, but each window keeps its own copy in its
// Redux store. The middleware below recolors the config on its way into that copy, so a
// theme only affects one window and survives edits to hyper.js. The choice lives in
// sessionStorage: separate for each window, kept across Cmd+Shift+R, gone when it closes.
//
// Add or replace themes in hyper.js → config.devdeck.themes, same shape as palettes.js. Colors
// a theme leaves out come from hyper.js.

const STORE_KEY = 'devdeck.theme';
const COLOR_KEYS = [
  'foregroundColor', 'backgroundColor', 'selectionColor', 'borderColor', 'cursorColor', 'cursorAccentColor',
];
const SIDEBAR_KEYS = ['sidebarColor', 'surfaceColor', 'activeColor', 'dimColor', 'mutedColor'];

// Evicted from the cache like this file is in index.js, so palette edits reload too.
delete require.cache[require.resolve('./palettes')];
const THEMES = require('./palettes');

function current() {
  try { return window.sessionStorage.getItem(STORE_KEY) || null; } catch (e) { return null; }
}

function allThemes(cfg) {
  return Object.assign({}, THEMES, (cfg.devdeck || {}).themes || {});
}

function pick(src, keys) {
  const out = {};
  for (const k of keys) if (src && src[k]) out[k] = src[k];
  return out;
}

// A copy of cfg with the theme's colors, or cfg itself when there is no such theme.
function recolor(cfg, name) {
  const theme = name && allThemes(cfg)[name];
  if (!theme) return cfg;
  return Object.assign({}, cfg, pick(theme, COLOR_KEYS), {
    colors: Object.assign({}, cfg.colors, theme.colors),
    devdeck: Object.assign({}, cfg.devdeck, pick(theme.devdeck, SIDEBAR_KEYS)),
  });
}

// Rows for the picker. "Default" is whatever hyper.js says, so a theme with the same
// colors would be a duplicate and is left out unless it is the one in use.
function list(cfg) {
  const same = (t) => t.backgroundColor === cfg.backgroundColor && (t.colors || {}).red === (cfg.colors || {}).red;
  const rows = [{ name: null, label: 'Default', cfg }];
  for (const [name, theme] of Object.entries(allThemes(cfg))) {
    if (!theme || (same(theme) && name !== current())) continue;
    rows.push({ name, label: theme.label || name, cfg: recolor(cfg, name) });
  }
  return rows;
}

// Sets this window's theme (null = hyper.js colors) and repaints it.
function select(name) {
  if (name) window.sessionStorage.setItem(STORE_KEY, name);
  else window.sessionStorage.removeItem(STORE_KEY);
  // Same action Hyper sends when hyper.js changes; the middleware applies the theme.
  const { bellSound } = window.store.getState().ui;
  const config = Object.assign({}, window.config.getConfig(), { bellSound });
  window.store.dispatch({ type: 'CONFIG_RELOAD', config, now: Date.now() });
}

// restyle(cfg) rebuilds the plugin's CSS, for the new colors and because the CSS from the
// main process can be from an older version of the plugin. Every action goes through
// here, terminal output included, so anything but a config change leaves at once.
const middleware = (restyle) => () => (next) => (action) => {
  if (!action || (action.type !== 'CONFIG_RELOAD' && action.type !== 'CONFIG_LOAD')) return next(action);
  let themed = action;
  try {
    const config = restyle(recolor(action.config, current()));
    if (config.css !== action.config.css) themed = Object.assign({}, action, { config });
  } catch (e) {
    console.error('[devdeck] could not apply the window theme', e);
  }
  return next(themed);
};

module.exports = { THEMES, current, recolor, list, select, middleware };
