'use strict';
// Terminal behaviour for hyper-devdeck. Hyper 3.4 ships xterm.js 4.19.
//
// - Shift+Enter sends ESC+Return, which Claude Code and zsh both read as "new line".
//   It's the sequence Claude Code's /terminal-setup installs for VS Code and Zed.
// - OSC 8 links (text with a hidden URL, like Claude Code's artifact titles) become
//   clickable. xterm.js 4 ignores OSC 8, so we note where each link was printed and
//   serve it through a link provider.

const NEWLINE = '\x1b\r';
const SAFE_URL = /^(https?|mailto):/i;
const VISIBLE_URL = /https?:\/\//i;
const MAX_LINKS = 500;

// Attaching a key handler replaces Hyper's own `e => !e.catched`, so keep that rule:
// keys a Hyper keymap already handled never reach the shell.
function keyHandler(send) {
  return (e) => {
    if (e.catched) return false;
    const shiftEnter = e.key === 'Enter' && e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey && !e.isComposing;
    if (!shiftEnter) return true;
    if (e.type === 'keydown') {
      e.preventDefault();
      send(NEWLINE);
    }
    return false; // also swallow keypress/keyup so xterm doesn't send a plain \r
  };
}

// Records OSC 8 links as rows relative to a marker, so they stay on the right line
// as output scrolls. Before handing a link out, the text under it is read again and
// compared, so links that were cleared, repainted or reflowed just stop matching.
function trackLinks(xterm) {
  let links = [];
  let pending = null;

  const alive = (l) => !l.marker.isDisposed && l.marker.line >= 0;

  function readText(l) {
    const buf = xterm.buffer.normal;
    const top = l.marker.line;
    let text = '';
    for (let r = l.r1; r <= l.r2; r++) {
      const line = buf.getLine(top + r);
      if (!line) return null;
      text += line.translateToString(false, r === l.r1 ? l.x1 : 0, r === l.r2 ? l.x2 + 1 : xterm.cols);
    }
    return text;
  }

  // Start and end as cell offsets, to compare ranges.
  function span(l) {
    const top = l.marker.line;
    return [(top + l.r1) * xterm.cols + l.x1, (top + l.r2) * xterm.cols + l.x2];
  }

  function open(uri) {
    const marker = xterm.registerMarker(0); // undefined on the alt screen: no link there
    if (!marker) return null;
    // cursorX === cols means the next character wraps to the next row
    const wrap = xterm.buffer.active.cursorX >= xterm.cols;
    return { uri, marker, r1: wrap ? 1 : 0, x1: wrap ? 0 : xterm.buffer.active.cursorX };
  }

  function close(p) {
    if (!alive(p)) return;
    const buf = xterm.buffer.active;
    let r2 = buf.baseY + buf.cursorY - p.marker.line;
    let x2 = Math.min(buf.cursorX, xterm.cols) - 1;
    if (x2 < 0) { r2 -= 1; x2 = xterm.cols - 1; } // cursor at column 0: the link ended on the row above
    const link = { uri: p.uri, marker: p.marker, r1: p.r1, x1: p.x1, r2, x2 };
    link.text = r2 < p.r1 || (r2 === p.r1 && x2 < p.x1) ? null : readText(link);
    // Visible URLs are already clickable through Hyper's web-links addon, which uses a
    // separate click path; linking them here too would open every such URL twice.
    if (!link.text || !link.text.trim() || VISIBLE_URL.test(link.text)) { p.marker.dispose(); return; }

    // Claude Code repaints the same spot many times; the newest link there wins.
    const [s, e] = span(link);
    links = links.filter((l) => {
      if (!alive(l)) return false;
      const [ls, le] = span(l);
      if (ls > e || le < s) return true;
      l.marker.dispose();
      return false;
    });
    links.push(link);
    while (links.length > MAX_LINKS) links.shift().marker.dispose();
  }

  // OSC 8 payload is "params;uri". A URI opens a link, an empty one closes it.
  function onOsc(data) {
    const i = data.indexOf(';');
    const uri = i < 0 ? '' : data.slice(i + 1);
    if (pending) { close(pending); pending = null; }
    if (uri && SAFE_URL.test(uri)) pending = open(uri);
    return true;
  }

  // Links on buffer line `y` (1-based), as { link, range } with 1-based inclusive ranges.
  function linksAt(y) {
    if (xterm.buffer.active.type !== 'normal') return [];
    const row = y - 1;
    const found = [];
    for (const l of links) {
      if (!alive(l)) continue;
      const top = l.marker.line;
      if (row < top + l.r1 || row > top + l.r2 || readText(l) !== l.text) continue;
      found.push({
        link: l,
        range: { start: { x: l.x1 + 1, y: top + l.r1 + 1 }, end: { x: l.x2 + 1, y: top + l.r2 + 1 } },
      });
    }
    return found;
  }

  return { onOsc, linksAt };
}

// Same rule as Hyper's web links: if webLinksActivationKey is set, that modifier must be held.
function openUrl(event, uri) {
  let key = '';
  try { key = window.config.getConfig().webLinksActivationKey || ''; } catch (e) { /* plain click */ }
  if (key && !(event && event[`${key}Key`])) return;
  try {
    Promise.resolve(require('electron').shell.openExternal(uri))
      .catch((err) => console.error('[devdeck] could not open link', err));
  } catch (err) {
    console.error('[devdeck] could not open link', err);
  }
}

function installLinks(xterm) {
  if (!xterm.parser || typeof xterm.parser.registerOscHandler !== 'function'
      || typeof xterm.registerLinkProvider !== 'function' || typeof xterm.registerMarker !== 'function') {
    console.warn('[devdeck] xterm.js has no OSC/link API here; hidden-URL links stay plain text');
    return;
  }
  const tracker = trackLinks(xterm);
  // Shows where a hidden link goes before you click it.
  const setTitle = (text) => { if (xterm.element) xterm.element.title = text; };
  xterm.parser.registerOscHandler(8, tracker.onOsc);
  xterm.registerLinkProvider({
    provideLinks(y, callback) {
      const found = tracker.linksAt(y).map(({ link, range }) => ({
        range,
        text: link.text,
        activate: (event) => openUrl(event, link.uri),
        hover: () => setTitle(link.uri),
        leave: () => setTitle(''),
      }));
      callback(found.length ? found : undefined);
    },
  });
}

// Hyper reuses an xterm when panes re-render, so links are set up once per xterm.
// The key handler is attached on every decorate because Hyper re-attaches its own.
const linked = new WeakSet();

exports.decorateTerm = (Term, { React }) => class DevdeckTerm extends React.Component {
  constructor(props) {
    super(props);
    this.onDecorated = this.onDecorated.bind(this);
  }

  onDecorated(term) {
    if (this.props.onDecorated) this.props.onDecorated(term);
    const xterm = term && term.term;
    if (!xterm) return;
    try {
      xterm.attachCustomKeyEventHandler(keyHandler((data) => {
        window.rpc.emit('data', { uid: this.props.uid, data, escaped: false });
      }));
      if (!linked.has(xterm)) {
        linked.add(xterm);
        installLinks(xterm);
      }
    } catch (e) {
      console.error('[devdeck] terminal setup failed', e);
    }
  }

  render() {
    return React.createElement(Term, Object.assign({}, this.props, { onDecorated: this.onDecorated }));
  }
};

// Exposed for tests
exports._internal = { keyHandler, trackLinks, NEWLINE };
