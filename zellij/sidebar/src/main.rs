//! Night-violet session sidebar and status bar for zellij.
//!
//! One plugin, two modes (layout option `mode "bar"` picks the second):
//! - sidebar: rounded "Sessions" panel with a card per tab, then "System Monitor"
//!   (three arc gauges over a CPU graph) and "Git Status" panels at the bottom.
//!   Space between panels is left transparent so the terminal's background
//!   image shows through.
//! - bar: one full-width line with folder, branch, clean state, CPU, RAM,
//!   battery and the shell version.

use std::collections::{BTreeMap, HashMap};
use std::path::PathBuf;
use std::time::{SystemTime, UNIX_EPOCH};
use unicode_width::{UnicodeWidthChar, UnicodeWidthStr};
use zellij_tile::prelude::*;

type Rgb = (u8, u8, u8);

/// Marker for "no background": the terminal's own background (and image) shows.
const CLEAR: Rgb = (1, 2, 3);
const PANEL_BG: Rgb = (0x15, 0x12, 0x24);
const BAR_BG: Rgb = (0x15, 0x12, 0x24);
const BORDER: Rgb = (0x34, 0x2b, 0x55);
const CARD_BG: Rgb = (0x26, 0x1f, 0x42);
const HOVER_BG: Rgb = (0x1d, 0x18, 0x33);
const TEXT: Rgb = (0xe8, 0xe4, 0xf6);
const SUB: Rgb = (0x9d, 0x95, 0xbd);
const MUTED: Rgb = (0x5f, 0x57, 0x80);
const DIM: Rgb = (0x3a, 0x33, 0x58);
const PURPLE: Rgb = (0xa7, 0x7b, 0xf3);
const BLUE: Rgb = (0x60, 0xa5, 0xfa);
const GREEN: Rgb = (0x4a, 0xde, 0x80);
const TEAL: Rgb = (0x2d, 0xd4, 0xbf);
const YELLOW: Rgb = (0xfa, 0xcc, 0x15);
const ORANGE: Rgb = (0xfb, 0x92, 0x3c);
const RED: Rgb = (0xf8, 0x71, 0x71);
const CLAUDE: Rgb = (0xec, 0x8a, 0x7a);

const TICK: f64 = 1.0;
const HISTORY: usize = 64; // CPU samples kept for the graph (two per braille column)
const SYSTEM_ROWS: usize = 9;
const GIT_ROWS: usize = 5;

#[derive(Default)]
struct Card {
    position: usize,
    active: bool,
    title: String,
    subtitle: String,
    icon: &'static str,
    icon_color: Rgb,
    status: Option<Rgb>,
    pane_id: Option<u32>,
    program: String,
    running_since: Option<u64>,
}

#[derive(Default, Clone)]
struct Git {
    branch: String,
    ahead: u32,
    behind: u32,
    changed: u32,
}

#[derive(Default)]
struct State {
    bar: bool,
    tabs: Vec<TabInfo>,
    panes: HashMap<usize, Vec<PaneInfo>>,
    cards: Vec<Card>,
    hits: Vec<(usize, usize, usize)>, // first row, last row, tab position
    plus: Option<(usize, usize)>,     // row, column of the + button
    active_cwd: Option<PathBuf>,
    home: String,
    hovered: Option<usize>,
    started: HashMap<u32, (String, u64)>, // pane id -> (program, unix secs it started)
    git: Option<Git>,
    cpu: Vec<u8>,
    mem: Option<u8>,
    battery: Option<(u8, bool)>,
    shell: String,
    ticks: u64,
    can_run: bool,
}

register_plugin!(State);

impl ZellijPlugin for State {
    fn load(&mut self, config: BTreeMap<String, String>) {
        self.bar = config.get("mode").map(|m| m == "bar").unwrap_or(false);
        request_permission(&[
            PermissionType::ReadApplicationState,
            PermissionType::ChangeApplicationState,
            PermissionType::RunCommands,
        ]);
        // Stay focusable until permission is answered, so the prompt can take a "y"
        subscribe(&[
            EventType::TabUpdate,
            EventType::PaneUpdate,
            EventType::Mouse,
            EventType::PermissionRequestResult,
            EventType::Timer,
            EventType::RunCommandResult,
        ]);
        self.home = std::env::var("HOME").unwrap_or_default();
    }

    fn update(&mut self, event: Event) -> bool {
        match event {
            Event::TabUpdate(tabs) => {
                self.tabs = tabs;
                self.rebuild();
                true
            }
            Event::PaneUpdate(manifest) => {
                self.panes = manifest.panes;
                self.rebuild();
                true
            }
            Event::PermissionRequestResult(result) => {
                set_selectable(false);
                self.can_run = result == PermissionStatus::Granted;
                self.rebuild();
                self.poll();
                if self.can_run {
                    let mut ctx = BTreeMap::new();
                    ctx.insert("kind".to_string(), "shell".to_string());
                    run_command(&["zsh", "--version"], ctx);
                }
                set_timeout(TICK);
                true
            }
            Event::Timer(_) => {
                self.ticks += 1;
                if self.ticks % 2 == 0 {
                    self.poll();
                }
                set_timeout(TICK);
                true // redraw for the running timers
            }
            Event::RunCommandResult(code, stdout, _stderr, ctx) => {
                let out = String::from_utf8_lossy(&stdout).to_string();
                match ctx.get("kind").map(String::as_str) {
                    Some("git") => self.git = if code == Some(0) { parse_git(&out) } else { None },
                    Some("sys") => self.parse_sys(&out),
                    Some("shell") => self.shell = out.split_whitespace().take(2).collect::<Vec<_>>().join(" "),
                    _ => {}
                }
                true
            }
            Event::Mouse(mouse) => self.on_mouse(mouse),
            _ => false,
        }
    }

    fn render(&mut self, rows: usize, cols: usize) {
        let lines = if self.bar { self.draw_bar(cols) } else { self.draw_sidebar(rows, cols) };
        let mut buf = String::new();
        for (i, line) in lines.iter().take(rows).enumerate() {
            line.render(&mut buf);
            buf.push_str("\x1b[0m");
            if i + 1 < rows.min(lines.len()) {
                buf.push('\n');
            }
        }
        print!("{}", buf);
    }
}

impl State {
    fn rebuild(&mut self) {
        let mut cards = Vec::with_capacity(self.tabs.len());
        self.active_cwd = None;
        for tab in &self.tabs {
            let pane = self.panes.get(&tab.position).and_then(|ps| {
                ps.iter()
                    .filter(|p| !p.is_plugin && !p.exited)
                    .find(|p| p.is_focused)
                    .or_else(|| ps.iter().find(|p| !p.is_plugin && !p.exited))
            });
            let (cwd, argv, raw_title) = match pane {
                Some(p) => (
                    get_pane_cwd(PaneId::Terminal(p.id)).ok(),
                    get_pane_running_command(PaneId::Terminal(p.id)).unwrap_or_default(),
                    p.title.clone(),
                ),
                None => (None, Vec::new(), tab.name.clone()),
            };
            if tab.active {
                self.active_cwd = cwd.clone();
            }
            let mut card = make_card(tab, cwd, &argv, &raw_title, &self.home);
            card.pane_id = pane.map(|p| p.id);
            if let (Some(id), false) = (card.pane_id, card.program.is_empty()) {
                let entry = self.started.entry(id).or_insert((card.program.clone(), now()));
                if entry.0 != card.program {
                    *entry = (card.program.clone(), now());
                }
                card.running_since = Some(entry.1);
            } else if let Some(id) = card.pane_id {
                self.started.remove(&id);
            }
            cards.push(card);
        }
        let active_changed = self.cards.iter().find(|c| c.active).map(|c| c.pane_id)
            != cards.iter().find(|c| c.active).map(|c| c.pane_id);
        self.cards = cards;
        if active_changed {
            self.poll_git();
        }
    }

    fn poll(&mut self) {
        if !self.can_run {
            return;
        }
        self.poll_git();
        let mut ctx = BTreeMap::new();
        ctx.insert("kind".to_string(), "sys".to_string());
        run_command(
            &["sh", "-c", "sysctl -n vm.loadavg hw.ncpu; memory_pressure -Q 2>/dev/null | tail -1; pmset -g batt 2>/dev/null | tail -1"],
            ctx,
        );
    }

    fn poll_git(&mut self) {
        if !self.can_run {
            return;
        }
        let Some(cwd) = self.active_cwd.clone() else {
            self.git = None;
            return;
        };
        let mut ctx = BTreeMap::new();
        ctx.insert("kind".to_string(), "git".to_string());
        let dir = cwd.to_string_lossy().to_string();
        run_command(&["git", "-C", &dir, "status", "--porcelain=v2", "--branch"], ctx);
    }

    fn parse_sys(&mut self, out: &str) {
        let mut lines = out.lines();
        // "{ 2.31 2.10 1.98 }" then the CPU count
        let load = lines.next().and_then(|l| {
            l.trim_matches(|c| c == '{' || c == '}' || c == ' ').split_whitespace().next()?.parse::<f32>().ok()
        });
        let ncpu = lines.next().and_then(|l| l.trim().parse::<f32>().ok()).unwrap_or(1.0);
        if let Some(load) = load {
            self.cpu.push(((load / ncpu) * 100.0).clamp(0.0, 100.0) as u8);
            if self.cpu.len() > HISTORY {
                self.cpu.remove(0);
            }
        }
        for line in lines {
            if line.contains("free percentage") {
                self.mem = line
                    .rsplit(':')
                    .next()
                    .and_then(|v| v.trim().trim_end_matches('%').parse::<u8>().ok())
                    .map(|free| 100 - free.min(100));
            } else if line.contains("InternalBattery") {
                let pct = line.split_whitespace().find(|w| w.ends_with("%;")).and_then(|w| w.trim_end_matches("%;").parse::<u8>().ok());
                let charging = (line.contains("charging;") && !line.contains("discharging")) || line.contains("charged");
                self.battery = pct.map(|p| (p, charging));
            }
        }
    }

    /// Returns true when the view needs a redraw (hover changed).
    fn on_mouse(&mut self, mouse: Mouse) -> bool {
        if self.bar {
            return false;
        }
        if let Mouse::Hover(line, _) = mouse {
            let hit = self.card_at(line);
            let changed = hit != self.hovered;
            self.hovered = hit;
            return changed;
        }
        let active = self.tabs.iter().find(|t| t.active).map(|t| t.position).unwrap_or(0);
        match mouse {
            Mouse::LeftClick(line, col) if line >= 0 => {
                if let Some((row, x)) = self.plus {
                    if line as usize == row && col + 1 >= x && col <= x + 2 {
                        let cwd = self.active_cwd.as_ref().map(|p| p.to_string_lossy().to_string());
                        new_tab(None::<String>, cwd);
                        return false;
                    }
                }
                if let Some(pos) = self.card_at(line) {
                    switch_tab_to(pos as u32 + 1);
                }
            }
            Mouse::ScrollUp(_) if active > 0 => switch_tab_to(active as u32),
            Mouse::ScrollDown(_) if active + 1 < self.tabs.len() => switch_tab_to(active as u32 + 2),
            _ => {}
        }
        false
    }

    fn card_at(&self, line: isize) -> Option<usize> {
        if line < 0 {
            return None;
        }
        let line = line as usize;
        self.hits.iter().find(|(a, b, _)| line >= *a && line <= *b).map(|h| h.2)
    }

    // ── Sidebar ─────────────────────────────────────────────────────────────

    fn draw_sidebar(&mut self, rows: usize, cols: usize) -> Vec<Line> {
        self.hits.clear();
        self.plus = None;
        let mut out: Vec<Line> = (0..rows).map(|_| Line::blank(cols)).collect();
        if cols < 20 || rows < 6 {
            return out;
        }
        let (x0, x1) = (0, cols - 1); // panel spans x0..=x1

        // Bottom panels first, so we know how much room the sessions panel has
        let show_git = rows >= 5 + GIT_ROWS + 1;
        let show_sys = rows >= 5 + GIT_ROWS + SYSTEM_ROWS + 2;
        let mut bottom = rows;
        if show_git {
            bottom -= GIT_ROWS;
            self.git_panel(&mut out[bottom..bottom + GIT_ROWS], x0, x1);
        }
        if show_sys {
            bottom -= SYSTEM_ROWS + 1;
            self.system_panel(&mut out[bottom..bottom + SYSTEM_ROWS], x0, x1);
        }

        // Sessions panel: header, cards, then closes; leaves a gap for the artwork
        let max_cards = bottom.saturating_sub(1 + 3 + 1) / 2; // gap, top+header+bottom border
        let fit = max_cards.max(1).min(self.cards.len().max(1));
        let active_idx = self.cards.iter().position(|c| c.active).unwrap_or(0);
        let start = if active_idx < fit { 0 } else { active_idx + 1 - fit };
        let height = 3 + fit.min(self.cards.len()) * 2 + 1; // borders, header, cards, padding
        let height = height.min(bottom);
        boxed(&mut out[..height], x0, x1);

        let header = &mut out[1];
        header.text(x0 + 2, "\u{f0328}", PURPLE, PANEL_BG, false); // layers
        header.text(x0 + 4, "Sessions", TEXT, PANEL_BG, true);
        badge(header, x0 + 13, &self.cards.len().to_string(), TEXT, PURPLE, PANEL_BG);
        let plus_x = x1.saturating_sub(4);
        header.text(plus_x, "\u{f0415}", SUB, PANEL_BG, false); // plus
        self.plus = Some((1, plus_x));

        let mut y = 2;
        for card in self.cards.iter().skip(start).take(fit) {
            if y + 2 > height - 1 {
                break;
            }
            let hovered = self.hovered == Some(card.position) && !card.active;
            draw_card(&mut out[y..y + 2], card, x0 + 1, x1 - 1, hovered);
            self.hits.push((y, y + 1, card.position));
            y += 2;
        }
        if start > 0 {
            out[1].text(x0 + 16, &format!("▲{}", start), MUTED, PANEL_BG, false);
        }
        let hidden = self.cards.len().saturating_sub(start + fit);
        if hidden > 0 && height >= 1 {
            out[height - 1].text(x0 + 3, &format!(" ▼ {} more ", hidden), SUB, PANEL_BG, false);
        }
        out
    }

    fn system_panel(&self, rows: &mut [Line], x0: usize, x1: usize) {
        boxed(rows, x0, x1);
        rows[1].text(x0 + 2, "\u{f0430}", PURPLE, PANEL_BG, false); // pulse
        rows[1].text(x0 + 4, "System Monitor", TEXT, PANEL_BG, false);
        let live = if self.cpu.is_empty() { MUTED } else { GREEN };
        rows[1].text(x1 - 2, "●", live, PANEL_BG, false);

        // Three arc gauges, 7 columns each
        let inner = x1 - x0 - 1;
        let gap = inner.saturating_sub(21) / 4;
        let cpu = self.cpu.last().copied();
        let gauges: [(&str, &str, Option<u8>, Rgb); 3] = [
            ("\u{f14de}", "CPU", cpu, BLUE),           // rocket
            ("\u{f061a}", "RAM", self.mem, PURPLE),    // chip
            (
                if self.battery.map(|b| b.1).unwrap_or(false) { "\u{f0084}" } else { "\u{f0079}" },
                "BAT",
                self.battery.map(|b| b.0),
                TEAL,
            ),
        ];
        for (i, (icon, label, pct, color)) in gauges.iter().enumerate() {
            let gx = x0 + 1 + gap + i * (7 + gap);
            gauge(&mut rows[2..6], gx, icon, label, *pct, *color);
        }

        // CPU history as a two-row braille line graph, blue fading into purple
        let graph_w = x1 - x0 - 3;
        let (top, bottom) = braille_graph(&self.cpu, graph_w);
        for (i, (t, b)) in top.iter().zip(bottom.iter()).enumerate() {
            let color = mix(PURPLE, BLUE, i as f32 / graph_w.max(1) as f32);
            rows[6].cell(x0 + 2 + i, &t.to_string(), color, PANEL_BG, false);
            rows[7].cell(x0 + 2 + i, &b.to_string(), color, PANEL_BG, false);
        }
    }

    fn git_panel(&self, rows: &mut [Line], x0: usize, x1: usize) {
        boxed(rows, x0, x1);
        rows[1].text(x0 + 2, "\u{f02a2}", PURPLE, PANEL_BG, false); // git
        rows[1].text(x0 + 4, "Git Status", TEXT, PANEL_BG, false);
        match &self.git {
            Some(g) => {
                let dot = if g.changed == 0 { GREEN } else { YELLOW };
                rows[1].text(x1 - 2, "●", dot, PANEL_BG, false);
                rows[2].text(x0 + 2, "\u{e725}", PURPLE, PANEL_BG, false);
                let ab = format!("↑{} ↓{}", g.ahead, g.behind);
                let ab_w = UnicodeWidthStr::width(ab.as_str());
                let branch = truncate(&g.branch, x1.saturating_sub(x0 + 8 + ab_w));
                rows[2].text(x0 + 4, &branch, TEXT, PANEL_BG, false);
                rows[2].text(x1 - 1 - ab_w, &format!("↑{}", g.ahead), if g.ahead > 0 { GREEN } else { SUB }, PANEL_BG, false);
                rows[2].text(x1 - 1 - ab_w + UnicodeWidthStr::width(format!("↑{} ", g.ahead).as_str()), &format!("↓{}", g.behind), if g.behind > 0 { YELLOW } else { SUB }, PANEL_BG, false);
                if g.changed == 0 {
                    rows[3].text(x0 + 2, "\u{f05e0}", GREEN, PANEL_BG, false); // check circle
                    rows[3].text(x0 + 4, "Clean", GREEN, PANEL_BG, false);
                    rows[3].text(x0 + 10, "working tree", SUB, PANEL_BG, false);
                } else {
                    let n = g.changed;
                    rows[3].text(x0 + 2, "\u{f0028}", YELLOW, PANEL_BG, false); // alert circle
                    rows[3].text(x0 + 4, &n.to_string(), YELLOW, PANEL_BG, true);
                    let w = n.to_string().len();
                    rows[3].text(x0 + 5 + w, if n == 1 { "file changed" } else { "files changed" }, SUB, PANEL_BG, false);
                }
            }
            None => {
                rows[1].text(x1 - 2, "●", MUTED, PANEL_BG, false);
                rows[2].text(x0 + 2, "\u{e725}", MUTED, PANEL_BG, false);
                rows[2].text(x0 + 4, "not a git repo", MUTED, PANEL_BG, false);
            }
        }
    }

    // ── Bottom bar ──────────────────────────────────────────────────────────

    fn draw_bar(&self, cols: usize) -> Vec<Line> {
        let mut l = Line::filled(cols, BAR_BG);
        let mut x = 2;
        let sep = |l: &mut Line, x: &mut usize| {
            l.text(*x + 1, "│", BORDER, BAR_BG, false);
            *x += 4;
        };
        let path = self.active_cwd.as_ref().map(|p| self.tilde(&p.to_string_lossy())).unwrap_or_default();
        l.text(x, "\u{f024b}", PURPLE, BAR_BG, false);
        let path = truncate_left(&path, 40);
        l.text(x + 2, &path, TEXT, BAR_BG, false);
        x += 3 + UnicodeWidthStr::width(path.as_str());

        sep(&mut l, &mut x);
        match &self.git {
            Some(g) => {
                l.text(x, "\u{e725}", PURPLE, BAR_BG, false);
                l.text(x + 2, &g.branch, PURPLE, BAR_BG, false);
                x += 3 + UnicodeWidthStr::width(g.branch.as_str());
                sep(&mut l, &mut x);
                let (icon, text, color) = if g.changed == 0 {
                    ("✓", "Clean".to_string(), GREEN)
                } else {
                    ("●", format!("{} changed", g.changed), YELLOW)
                };
                l.text(x, icon, color, BAR_BG, true);
                l.text(x + 2, &text, color, BAR_BG, false);
                x += 3 + UnicodeWidthStr::width(text.as_str());
            }
            None => {
                l.text(x, "\u{e725}", MUTED, BAR_BG, false);
                l.text(x + 2, "not a git repo", MUTED, BAR_BG, false);
                x += 16;
            }
        }

        let cpu = self.cpu.last().copied();
        let stats = [
            ("\u{f061a}", cpu, level(cpu.unwrap_or(0), BLUE)),
            ("\u{f01bc}", self.mem, level(self.mem.unwrap_or(0), PURPLE)),
            ("\u{f0079}", self.battery.map(|b| b.0), TEAL),
        ];
        for (icon, pct, color) in stats {
            if pct.is_none() && icon == "\u{f0079}" {
                continue; // no battery on this Mac
            }
            sep(&mut l, &mut x);
            l.text(x, icon, color, BAR_BG, false);
            let t = pct.map(|p| format!("{}%", p)).unwrap_or_else(|| "—".into());
            l.text(x + 2, &t, TEXT, BAR_BG, false);
            x += 3 + UnicodeWidthStr::width(t.as_str());
        }

        if !self.shell.is_empty() {
            let t = &self.shell;
            let w = UnicodeWidthStr::width(t.as_str());
            let rx = cols.saturating_sub(w + 4);
            if rx > x + 2 {
                l.text(rx - 2, "\u{f0463}", PURPLE, BAR_BG, false); // rocket
                l.text(rx, t, SUB, BAR_BG, false);
            }
        }
        vec![l]
    }

    fn tilde(&self, p: &str) -> String {
        if !self.home.is_empty() && p.starts_with(&self.home) {
            format!("~{}", &p[self.home.len()..])
        } else {
            p.to_string()
        }
    }
}

// ── Cards ───────────────────────────────────────────────────────────────────

fn make_card(tab: &TabInfo, cwd: Option<PathBuf>, argv: &[String], raw_title: &str, home: &str) -> Card {
    let folder_path = cwd.as_ref().map(|p| p.to_string_lossy().to_string());
    let folder = match folder_path.as_deref() {
        Some(p) if p == home => "~".to_string(),
        Some(p) => p.rsplit('/').next().unwrap_or(p).to_string(),
        None => String::new(),
    };
    let tilde = |p: &str| if !home.is_empty() && p.starts_with(home) { format!("~{}", &p[home.len()..]) } else { p.to_string() };

    let (is_claude, clean_title) = strip_claude_marker(raw_title);
    let program = program_name(argv);
    let claude = is_claude || program == "claude";
    let shell_idle = !claude && matches!(program.as_str(), "" | "zsh" | "bash" | "fish" | "sh" | "login");

    let title = if claude {
        if clean_title.is_empty() { "Claude Code".to_string() } else { clean_title }
    } else if shell_idle {
        // Idle shell: show the folder; a renamed tab keeps its name
        if !tab.name.starts_with("Tab #") {
            tab.name.clone()
        } else if folder.is_empty() {
            "Terminal".to_string()
        } else {
            folder.clone()
        }
    } else {
        let cmdline = argv.iter().map(|a| a.rsplit('/').next().unwrap_or(a)).collect::<Vec<_>>().join(" ");
        if cmdline.is_empty() { clean_title } else { cmdline }
    };

    let (icon, icon_color) = if claude { ("✳", CLAUDE) } else { icon_for(&program, shell_idle) };

    let status = match tab.attention.status {
        AttentionStatus::NeedsYou => Some(YELLOW),
        AttentionStatus::Failed => Some(RED),
        AttentionStatus::Done | AttentionStatus::NewOutput => Some(GREEN),
        AttentionStatus::Working => Some(BLUE),
        _ if tab.has_bell_notification => Some(YELLOW),
        _ if !shell_idle => Some(GREEN), // something is running
        _ if tab.active => Some(PURPLE),
        _ => None,
    };

    // Idle shell: the title is already the folder, so show where it lives
    let subtitle = match folder_path.as_deref() {
        None => String::new(),
        Some(p) if shell_idle && title == folder => match p.rsplit_once('/') {
            Some((parent, _)) if !parent.is_empty() && p != home => format!("in {}", tilde(parent)),
            _ => "home".to_string(),
        },
        Some(_) => format!("in {}", folder),
    };

    let program = if shell_idle { String::new() } else { program };
    Card { position: tab.position, active: tab.active, title, subtitle, icon, icon_color, status, program, ..Default::default() }
}

/// Two rows: "● <icon> title  #N" / "  in folder  2m 05s".
fn draw_card(rows: &mut [Line], card: &Card, x0: usize, x1: usize, hovered: bool) {
    let bg = if card.active { CARD_BG } else if hovered { HOVER_BG } else { PANEL_BG };
    for r in rows.iter_mut() {
        for c in x0..=x1 {
            r.cell(c, " ", TEXT, bg, false);
        }
        if card.active {
            r.cell(x0, "▌", PURPLE, bg, false); // accent bar
        }
    }
    let (l1, l2) = rows.split_at_mut(1);
    let (l1, l2) = (&mut l1[0], &mut l2[0]);

    if let Some(color) = card.status {
        l1.cell(x0 + 2, "•", color, bg, true);
    }
    l1.cell(x0 + 4, card.icon, card.icon_color, bg, false);

    let badge = format!("#{}", card.position + 1);
    let bw = UnicodeWidthStr::width(badge.as_str());
    l1.text(x1 - bw, &badge, if card.active { SUB } else { MUTED }, bg, false);
    let tx = x0 + 6;
    let title = truncate(&card.title, (x1 - bw).saturating_sub(tx + 1));
    l1.text(tx, &title, if card.active { TEXT } else { SUB }, bg, card.active);

    let elapsed = card.running_since.map(|t| fmt_elapsed(now().saturating_sub(t))).unwrap_or_default();
    let ew = UnicodeWidthStr::width(elapsed.as_str());
    let sub_end = if ew > 0 { x1 - ew - 1 } else { x1 };
    l2.text(tx, &truncate(&card.subtitle, sub_end.saturating_sub(tx)), if card.active { SUB } else { MUTED }, bg, false);
    if ew > 0 {
        l2.text(x1 - ew, &elapsed, card.status.unwrap_or(SUB), bg, false);
    }
}

/// Claude Code titles start with ✳ or a braille spinner frame.
fn strip_claude_marker(title: &str) -> (bool, String) {
    let t = title.trim();
    let mut chars = t.chars();
    match chars.next() {
        Some(c) if c == '✳' || c == '✶' || c == '✻' || c == '✽' || c == '·' || ('\u{2800}'..='\u{28ff}').contains(&c) => {
            (true, chars.as_str().trim().to_string())
        }
        _ => (false, t.to_string()),
    }
}

/// The program that is really running: skips interpreters and `sudo` so that
/// `node …/claude` reads as claude and `sudo docker ps` as docker.
fn program_name(argv: &[String]) -> String {
    let names: Vec<String> = argv
        .iter()
        .filter(|a| !a.starts_with('-') || (a.len() > 1 && argv.first() == Some(a)))
        .map(|a| a.trim_start_matches('-').rsplit('/').next().unwrap_or("").to_string())
        .collect();
    if names.iter().any(|n| n == "claude" || n.starts_with("claude-")) {
        return "claude".into();
    }
    let skip = ["sudo", "env", "node", "bun", "python", "python3", "ruby", "npx", "time"];
    let mut it = names.iter().peekable();
    while let Some(n) = it.next() {
        if skip.contains(&n.as_str()) && it.peek().is_some() {
            continue;
        }
        return n.clone();
    }
    names.first().cloned().unwrap_or_default()
}

fn icon_for(program: &str, idle: bool) -> (&'static str, Rgb) {
    if idle {
        return ("\u{f489}", SUB); // terminal
    }
    match program {
        "git" | "lazygit" | "gh" | "tig" => ("\u{e702}", ORANGE),
        "npm" | "pnpm" | "yarn" | "next" | "vite" | "deno" | "node" | "bun" => ("\u{f0399}", GREEN),
        "docker" | "docker-compose" | "lazydocker" => ("\u{f0868}", BLUE),
        "ssh" | "mosh" | "scp" | "rsync" | "sftp" => ("\u{f048b}", TEAL),
        "vim" | "nvim" | "vi" | "nano" | "hx" | "micro" => ("\u{e62b}", GREEN),
        "python" | "python3" | "pip" | "pip3" | "uv" | "poetry" => ("\u{f0320}", YELLOW),
        "php" | "composer" | "artisan" | "herd" => ("\u{f031f}", PURPLE),
        "cargo" | "rustc" => ("\u{e7a8}", ORANGE),
        "go" => ("\u{e627}", TEAL),
        "brew" => ("\u{f0098}", YELLOW),
        "top" | "htop" | "btop" => ("\u{f012a}", GREEN),
        "curl" | "wget" | "http" => ("\u{f01a7}", BLUE),
        "tail" | "less" | "bat" | "man" => ("\u{f0219}", SUB),
        _ => ("\u{f018d}", PURPLE), // console
    }
}

// ── Drawing helpers ─────────────────────────────────────────────────────────

/// Rounded box over the given rows, filled with the panel background.
fn boxed(rows: &mut [Line], x0: usize, x1: usize) {
    let n = rows.len();
    if n < 2 {
        return;
    }
    for (i, r) in rows.iter_mut().enumerate() {
        for c in x0..=x1 {
            let ch = match (i, c) {
                (0, c) if c == x0 => "╭",
                (0, c) if c == x1 => "╮",
                (0, _) => "─",
                (i, c) if i == n - 1 && c == x0 => "╰",
                (i, c) if i == n - 1 && c == x1 => "╯",
                (i, _) if i == n - 1 => "─",
                (_, c) if c == x0 || c == x1 => "│",
                _ => " ",
            };
            let fg = if ch == " " { TEXT } else { BORDER };
            r.cell(c, ch, fg, PANEL_BG, false);
        }
    }
}

/// Text on a colored background, padded by one space on each side.
fn badge(line: &mut Line, x: usize, s: &str, fg: Rgb, bg: Rgb, outside: Rgb) {
    line.cell(x, "▐", bg, outside, false);
    line.text(x + 1, s, fg, bg, true);
    line.cell(x + 1 + UnicodeWidthStr::width(s), "▌", bg, outside, false);
}

/// A 7-wide, 4-tall arc gauge: the arc fills clockwise from bottom-left to
/// bottom-right, the icon sits inside, the value and label below.
///
///  ╭───╮
///  │ ◆ │
///   27%
///   CPU
fn gauge(rows: &mut [Line], x: usize, icon: &str, label: &str, pct: Option<u8>, color: Rgb) {
    // Arc cells in fill order: left side, top-left corner, top x3, top-right, right side
    let path = [(1, 1, "│"), (0, 1, "╭"), (0, 2, "─"), (0, 3, "─"), (0, 4, "─"), (0, 5, "╮"), (1, 5, "│")];
    let lit = pct.map(|p| ((p as usize * path.len()) + 50) / 100).unwrap_or(0);
    for (i, (row, col, ch)) in path.iter().enumerate() {
        let c = if i < lit { color } else { DIM };
        let ch = match (*ch, i < lit) {
            ("─", true) => "━",
            ("│", true) => "┃",
            (ch, _) => ch,
        };
        rows[*row].cell(x + col, ch, c, PANEL_BG, false);
    }
    rows[1].cell(x + 3, icon, color, PANEL_BG, false);
    let value = pct.map(|p| format!("{}%", p)).unwrap_or_else(|| "—".into());
    let vw = UnicodeWidthStr::width(value.as_str());
    rows[2].text(x + (7usize.saturating_sub(vw)) / 2, &value, TEXT, PANEL_BG, true);
    rows[3].text(x + 2, label, SUB, PANEL_BG, false);
}

/// Area graph in braille: two text rows, 8 dot rows, two samples per column.
fn braille_graph(values: &[u8], width: usize) -> (Vec<char>, Vec<char>) {
    // Dot bits: left column rows 0-3 = 0x01,0x02,0x04,0x40; right = 0x08,0x10,0x20,0x80
    const LEFT: [u32; 4] = [0x01, 0x02, 0x04, 0x40];
    const RIGHT: [u32; 4] = [0x08, 0x10, 0x20, 0x80];
    let mut top = vec![0u32; width];
    let mut bot = vec![0u32; width];
    let samples = width * 2;
    let take = values.len().min(samples);
    let offset = samples - take; // right-align the history
    for (i, v) in values[values.len() - take..].iter().enumerate() {
        let s = offset + i;
        let col = s / 2;
        let bits = if s % 2 == 0 { &LEFT } else { &RIGHT };
        // 0..=7 from the bottom; never fully empty so the line stays visible
        let level = ((*v as usize * 7) + 50) / 100;
        // Area graph: fill from the value down to the baseline
        for dot_row in (7 - level.min(7))..8 {
            if dot_row < 4 {
                top[col] |= bits[dot_row];
            } else {
                bot[col] |= bits[dot_row - 4];
            }
        }
    }
    // Baseline under columns with no data yet
    for c in 0..width {
        if top[c] == 0 && bot[c] == 0 && c * 2 + 1 < offset {
            bot[c] = 0x40 | 0x80;
        }
    }
    let to = |b: u32| char::from_u32(0x2800 + b).unwrap_or(' ');
    (top.into_iter().map(to).collect(), bot.into_iter().map(to).collect())
}

fn mix(a: Rgb, b: Rgb, t: f32) -> Rgb {
    let t = t.clamp(0.0, 1.0);
    let m = |x: u8, y: u8| (x as f32 + (y as f32 - x as f32) * t) as u8;
    (m(a.0, b.0), m(a.1, b.1), m(a.2, b.2))
}

fn level(pct: u8, calm: Rgb) -> Rgb {
    match pct {
        0..=59 => calm,
        60..=84 => YELLOW,
        _ => RED,
    }
}

fn parse_git(out: &str) -> Option<Git> {
    let mut g = Git::default();
    for line in out.lines() {
        if let Some(b) = line.strip_prefix("# branch.head ") {
            g.branch = if b == "(detached)" { "detached".into() } else { b.to_string() };
        } else if let Some(ab) = line.strip_prefix("# branch.ab ") {
            let mut it = ab.split_whitespace();
            g.ahead = it.next().and_then(|v| v.trim_start_matches('+').parse().ok()).unwrap_or(0);
            g.behind = it.next().and_then(|v| v.trim_start_matches('-').parse().ok()).unwrap_or(0);
        } else if !line.starts_with('#') && !line.is_empty() {
            g.changed += 1;
        }
    }
    if g.branch.is_empty() { None } else { Some(g) }
}

fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0)
}

fn fmt_elapsed(secs: u64) -> String {
    match secs {
        0..=59 => format!("{}s", secs),
        60..=3599 => format!("{}m {:02}s", secs / 60, secs % 60),
        _ => format!("{}h {:02}m", secs / 3600, (secs % 3600) / 60),
    }
}

fn truncate(s: &str, max: usize) -> String {
    if UnicodeWidthStr::width(s) <= max {
        return s.to_string();
    }
    let mut out = String::new();
    let mut used = 0;
    for ch in s.chars() {
        let cw = ch.width().unwrap_or(0);
        if used + cw + 1 > max {
            break;
        }
        out.push(ch);
        used += cw;
    }
    out.push('…');
    out
}

fn truncate_left(s: &str, max: usize) -> String {
    if UnicodeWidthStr::width(s) <= max {
        return s.to_string();
    }
    let chars: Vec<char> = s.chars().collect();
    let mut used = 1;
    let mut start = chars.len();
    while start > 0 {
        let cw = chars[start - 1].width().unwrap_or(0);
        if used + cw > max {
            break;
        }
        used += cw;
        start -= 1;
    }
    format!("…{}", chars[start..].iter().collect::<String>())
}

// ── A row of styled cells ───────────────────────────────────────────────────

#[derive(Clone)]
struct Cell {
    ch: String,
    fg: Rgb,
    bg: Rgb,
    bold: bool,
}

struct Line(Vec<Cell>);

impl Line {
    fn blank(w: usize) -> Self {
        Self::filled(w, CLEAR)
    }

    fn filled(w: usize, bg: Rgb) -> Self {
        Line(vec![Cell { ch: " ".into(), fg: TEXT, bg, bold: false }; w])
    }

    fn cell(&mut self, x: usize, ch: &str, fg: Rgb, bg: Rgb, bold: bool) {
        if let Some(c) = self.0.get_mut(x) {
            *c = Cell { ch: ch.into(), fg, bg, bold };
        }
    }

    fn text(&mut self, x: usize, s: &str, fg: Rgb, bg: Rgb, bold: bool) {
        let mut col = x;
        for ch in s.chars() {
            let cw = ch.width().unwrap_or(0);
            if cw == 0 {
                continue;
            }
            if col + cw > self.0.len() {
                break;
            }
            self.cell(col, &ch.to_string(), fg, bg, bold);
            for extra in 1..cw {
                self.cell(col + extra, "", fg, bg, bold); // covered by a wide char
            }
            col += cw;
        }
    }

    fn render(&self, buf: &mut String) {
        let mut last: Option<(Rgb, Rgb, bool)> = None;
        for c in &self.0 {
            if last != Some((c.fg, c.bg, c.bold)) {
                buf.push_str("\x1b[0m");
                if c.bold {
                    buf.push_str("\x1b[1m");
                }
                buf.push_str(&fg(c.fg));
                buf.push_str(&bg(c.bg));
                last = Some((c.fg, c.bg, c.bold));
            }
            buf.push_str(&c.ch);
        }
    }
}

fn fg((r, g, b): Rgb) -> String {
    format!("\x1b[38;2;{};{};{}m", r, g, b)
}

fn bg(c: Rgb) -> String {
    if c == CLEAR {
        return "\x1b[49m".into();
    }
    format!("\x1b[48;2;{};{};{}m", c.0, c.1, c.2)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn preview() {
        let mut st = State {
            cards: vec![
                Card { position: 0, active: true, title: "abuauf".into(), subtitle: "in ~/work/mitch/php".into(), icon: "\u{f489}", icon_color: SUB, status: Some(PURPLE), ..Default::default() },
                Card { position: 1, active: false, title: "Fix login flow".into(), subtitle: "in rihlati".into(), icon: "✳", icon_color: CLAUDE, status: Some(GREEN), running_since: Some(now() - 135), ..Default::default() },
            ],
            git: parse_git("# branch.head main\n# branch.ab +1 -0\n"),
            cpu: (0..64).map(|i| (30.0 + 25.0 * ((i as f32) / 5.0).sin() + ((i * 7) % 11) as f32) as u8).collect(),
            mem: Some(61),
            battery: Some((100, true)),
            shell: "zsh 5.9".into(),
            active_cwd: Some(PathBuf::from("/Users/me/work/mitch/php/abuauf")),
            home: "/Users/me".into(),
            ..Default::default()
        };
        let mut buf = String::new();
        for l in st.draw_sidebar(34, 32) {
            l.render(&mut buf);
            buf.push_str("\x1b[0m\n");
        }
        buf.push('\n');
        for l in st.draw_bar(110) {
            l.render(&mut buf);
            buf.push_str("\x1b[0m\n");
        }
        std::fs::write(std::env::temp_dir().join("sidebar-preview.ansi"), buf).unwrap();
        assert_eq!(program_name(&["node".into(), "/opt/x/bin/claude".into()]), "claude");
        assert_eq!(program_name(&["sudo".into(), "docker".into(), "ps".into()]), "docker");
        assert_eq!(strip_claude_marker("✳ Fix login"), (true, "Fix login".into()));
        assert_eq!(truncate("Alacritty cask Gatekeeper", 12), "Alacritty c…");
    }
}
