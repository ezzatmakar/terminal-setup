//! Night-violet session sidebar and status bar for zellij.
//!
//! One plugin, two modes (layout option `mode "bar"` picks the second):
//! - sidebar: a card per tab at the top; SYSTEM (CPU/RAM/battery bars and a
//!   CPU graph) and GIT (branch, last commit, changed files) at the bottom.
//!   No background is painted, so the terminal's wallpaper shows through.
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

const TRACK: Rgb = (0x3a, 0x33, 0x58);

const TICK: f64 = 0.25; // also the pet's frame time
const POLL_EVERY: u64 = 8; // ticks between system/git polls (2 s)
const HISTORY: usize = 60; // CPU samples kept for the graph (one per column)
const CARD_ROWS: usize = 2; // title, subtitle
const TILE: Rgb = (0x2d, 0x26, 0x4b);
const TILE_ACTIVE: Rgb = (0x3a, 0x30, 0x62);

#[derive(Default)]
struct Card {
    position: usize,
    tab_id: usize,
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
    files: Vec<(char, String)>, // status letter, path
    last_subject: String,
    last_when: String,
}

#[derive(Default)]
struct State {
    bar: bool,
    tabs: Vec<TabInfo>,
    panes: HashMap<usize, Vec<PaneInfo>>,
    cards: Vec<Card>,
    hits: Vec<(usize, usize, usize)>, // first row, last row, tab position
    plus: Option<(usize, usize)>,     // row, column of the + button
    close: Option<(usize, usize, usize)>, // row, column, tab id of the hovered card's ×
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
                if self.ticks % POLL_EVERY == 0 {
                    self.poll();
                }
                set_timeout(TICK);
                true // redraw for the running timers
            }
            Event::RunCommandResult(code, stdout, _stderr, ctx) => {
                let out = String::from_utf8_lossy(&stdout).to_string();
                match ctx.get("kind").map(String::as_str) {
                    Some("git") => {
                        let (subject, when) = self.git.as_ref().map(|g| (g.last_subject.clone(), g.last_when.clone())).unwrap_or_default();
                        self.git = if code == Some(0) { parse_git(&out) } else { None };
                        if let Some(g) = self.git.as_mut() {
                            g.last_subject = subject;
                            g.last_when = when;
                        }
                    }
                    Some("gitlog") => {
                        if let (Some(g), Some(0)) = (self.git.as_mut(), code) {
                            let mut parts = out.trim().splitn(2, '\u{1f}');
                            g.last_subject = parts.next().unwrap_or("").to_string();
                            g.last_when = short_age(parts.next().unwrap_or(""));
                        }
                    }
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
        let mut ctx = BTreeMap::new();
        ctx.insert("kind".to_string(), "gitlog".to_string());
        run_command(&["git", "-C", &dir, "log", "-1", "--format=%s%x1f%cr"], ctx);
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
                if let Some((row, x, id)) = self.close {
                    if line as usize == row && (col == x || col + 1 == x || col == x + 1) {
                        close_tab_with_id(id as u64);
                        self.hovered = None;
                        return true;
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
        let w = cols - 1; // keep one column clear next to the pane border

        // Header: "SESSIONS ▐2▌              +"
        let h = &mut out[1];
        h.text(2, "SESSIONS", MUTED, CLEAR, true);
        let count = self.cards.len().to_string();
        h.cell(11, "▐", TILE, CLEAR, false);
        h.text(12, &count, SUB, TILE, true);
        h.cell(12 + count.len(), "▌", TILE, CLEAR, false);
        let plus_x = w.saturating_sub(3);
        h.text(plus_x, "\u{f0415}", SUB, CLEAR, false);
        self.plus = Some((1, plus_x));

        // Bottom sections, dropped in order when the window is short
        let bottom = self.bottom_sections(w, rows.saturating_sub(3 + CARD_ROWS * 2));
        self.close = None;
        let bottom_top = rows - bottom.len();
        for (i, line) in bottom.into_iter().enumerate() {
            out[bottom_top + i] = line;
        }

        // Cards between the header and the bottom sections
        let first = 3;
        let room = bottom_top.saturating_sub(first + 1);
        let fit = (room / CARD_ROWS).max(1);
        let active_idx = self.cards.iter().position(|c| c.active).unwrap_or(0);
        let start = if active_idx < fit { 0 } else { active_idx + 1 - fit };
        let mut y = first;
        for card in self.cards.iter().skip(start).take(fit) {
            if y + CARD_ROWS > bottom_top {
                break;
            }
            let hovered = self.hovered == Some(card.position);
            draw_card(&mut out[y..y + CARD_ROWS], card, 1, w - 1, hovered);
            self.hits.push((y, y + CARD_ROWS - 1, card.position));
            if hovered && !card.active {
                self.close = Some((y, w - 3, card.tab_id));
            }
            y += CARD_ROWS;
        }
        if start > 0 {
            out[2].text(4, &format!("▲ {} more", start), MUTED, CLEAR, false);
        }
        let hidden = self.cards.len().saturating_sub(start + fit);
        if hidden > 0 && y < bottom_top {
            out[y].text(4, &format!("▼ {} more", hidden), MUTED, CLEAR, false);
        }
        out
    }

    /// SYSTEM and GIT sections, trimmed to fit `max` rows.
    fn bottom_sections(&self, w: usize, max: usize) -> Vec<Line> {
        let mut sys = vec![section(w, "\u{f0430}", "SYSTEM", if self.cpu.is_empty() { MUTED } else { GREEN })];
        let cpu = self.cpu.last().copied();
        sys.push(meter(w, "\u{f061a}", "CPU", cpu, BLUE, None, true));
        sys.push(meter(w, "\u{f035b}", "RAM", self.mem, PURPLE, None, true));
        if let Some((p, charging)) = self.battery {
            let icon = if charging { "\u{f0084}" } else { "\u{f0079}" };
            sys.push(meter(w, icon, "BAT", Some(p), TEAL, if charging { Some("⚡") } else { None }, false));
        }
        let mut graph = area_graph(&self.cpu, w - 3, 2);
        let mut caption = Line::blank(w);
        caption.text(2, "CPU · last 2 min", MUTED, CLEAR, false);

        let mut git = vec![section(w, "\u{f02a2}", "GIT", match &self.git {
            Some(g) if g.changed == 0 => GREEN,
            Some(_) => YELLOW,
            None => MUTED,
        })];
        let mut git_extra: Vec<Line> = Vec::new();
        match &self.git {
            Some(g) => {
                let mut l = Line::blank(w);
                l.text(2, "\u{e725}", PURPLE, CLEAR, false);
                let mut tail = String::new();
                if g.ahead > 0 { tail.push_str(&format!("↑{}", g.ahead)); }
                if g.behind > 0 { tail.push_str(&format!("{}↓{}", if tail.is_empty() { "" } else { " " }, g.behind)); }
                let tw = UnicodeWidthStr::width(tail.as_str());
                l.text(4, &truncate(&g.branch, w.saturating_sub(7 + tw)), TEXT, CLEAR, true);
                if tw > 0 {
                    l.text(w - 1 - tw, &tail, YELLOW, CLEAR, false);
                }
                git.push(l);

                let mut l = Line::blank(w);
                if g.changed == 0 {
                    l.text(2, "✓", GREEN, CLEAR, true);
                    l.text(4, "clean working tree", GREEN, CLEAR, false);
                } else {
                    l.text(2, "●", YELLOW, CLEAR, false);
                    l.text(4, &format!("{} changed", g.changed), YELLOW, CLEAR, false);
                }
                git.push(l);

                if !g.last_subject.is_empty() {
                    let mut l = Line::blank(w);
                    l.text(2, "\u{f0718}", MUTED, CLEAR, false); // commit
                    let when = &g.last_when;
                    let ww = UnicodeWidthStr::width(when.as_str());
                    l.text(4, &truncate(&g.last_subject, w.saturating_sub(7 + ww)), SUB, CLEAR, false);
                    l.text(w - 1 - ww, when, MUTED, CLEAR, false);
                    git.push(l);
                }
                for (st, path) in g.files.iter().take(4) {
                    let mut l = Line::blank(w);
                    let color = match st { 'A' | '?' => GREEN, 'D' => RED, _ => YELLOW };
                    l.text(4, &st.to_string(), color, CLEAR, true);
                    l.text(6, &truncate_left(path, w.saturating_sub(8)), SUB, CLEAR, false);
                    git_extra.push(l);
                }
                if g.files.len() > 4 {
                    let mut l = Line::blank(w);
                    l.text(6, &format!("+{} more", g.files.len() - 4), MUTED, CLEAR, false);
                    git_extra.push(l);
                }
            }
            None => {
                let mut l = Line::blank(w);
                l.text(2, "\u{e725}", MUTED, CLEAR, false);
                l.text(4, "not a git repo", MUTED, CLEAR, false);
                git.push(l);
            }
        }

        let mut pet = pet_lines(w, self.ticks);

        // Assemble, dropping the least important parts first
        loop {
            let mut out = Vec::new();
            out.extend(sys.iter().cloned());
            if !graph.is_empty() {
                out.extend(graph.iter().cloned());
                out.push(caption.clone());
            }
            if !pet.is_empty() {
                out.push(Line::blank(w));
                out.extend(pet.iter().cloned());
            }
            out.push(Line::blank(w));
            out.extend(git.iter().cloned());
            out.extend(git_extra.iter().cloned());
            out.push(Line::blank(w));
            if out.len() <= max {
                return out;
            }
            if !pet.is_empty() {
                pet.clear();
            } else if !git_extra.is_empty() {
                git_extra.pop();
            } else if !graph.is_empty() {
                graph.clear();
            } else if git.len() > 1 {
                git.truncate(1);
                git.clear();
            } else if !sys.is_empty() {
                sys.clear();
            } else {
                return Vec::new();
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
    Card { position: tab.position, tab_id: tab.tab_id, active: tab.active, title, subtitle, icon, icon_color, status, program, ..Default::default() }
}

/// A two-row card with soft rounded ends:
///
///   ▐ ▐✳▌• Project worktree c…  ⌘1 ▌
///   ▐ ▐ ▌  in rihlati        2m 05s ▌
///
/// Only the active and hovered cards get a background; hovering a card whose
/// title was cut short shows the whole title across both rows.
fn draw_card(rows: &mut [Line], card: &Card, x0: usize, x1: usize, hovered: bool) {
    let bg = if card.active { CARD_BG } else if hovered { HOVER_BG } else { CLEAR };
    let tile = if card.active { TILE_ACTIVE } else { TILE };
    for r in rows.iter_mut() {
        for c in x0..=x1 {
            r.cell(c, " ", TEXT, bg, false);
        }
        if bg != CLEAR {
            r.cell(x0, "▐", bg, CLEAR, false);
            r.cell(x1, "▌", bg, CLEAR, false);
        }
        if card.active && x0 > 0 {
            r.cell(x0 - 1, "▌", PURPLE, CLEAR, false);
        }
    }

    // Icon tile, two rows tall, status dot at its top-right corner
    let tx = x0 + 2;
    for r in 0..2 {
        rows[r].cell(tx, "▐", tile, bg, false);
        rows[r].cell(tx + 1, " ", TEXT, tile, false);
        rows[r].cell(tx + 2, "▌", tile, bg, false);
    }
    rows[0].cell(tx + 1, card.icon, card.icon_color, tile, false);
    if let Some(color) = card.status {
        rows[0].cell(tx + 3, "•", color, bg, true);
    }

    // Right side: ⌘N on the active card, × on a hovered one
    let right_w = if card.active && card.position < 9 {
        let badge = format!("⌘{}", card.position + 1);
        let bw = UnicodeWidthStr::width(badge.as_str());
        rows[0].text(x1 - 1 - bw, &badge, SUB, bg, false);
        bw + 2
    } else if hovered {
        rows[0].text(x1 - 2, "×", SUB, bg, true);
        3
    } else {
        1
    };

    let text_x = tx + 5;
    let title_fg = if card.active { TEXT } else { SUB };
    let title_max = (x1 - right_w).saturating_sub(text_x + 1);
    let full_w = UnicodeWidthStr::width(card.title.as_str());

    if hovered && !card.active && full_w > title_max {
        // Wrap the full title over both rows instead of the folder line
        let mut first = take_width(&card.title, title_max);
        if let Some(space) = first.rfind(' ').filter(|i| *i > 0) {
            first.truncate(space); // break between words
        }
        let rest = &card.title[first.len()..];
        rows[0].text(text_x, &first, title_fg, bg, true);
        rows[1].text(text_x, &truncate(rest.trim_start(), (x1 - 1).saturating_sub(text_x)), title_fg, bg, true);
        return;
    }

    rows[0].text(text_x, &truncate(&card.title, title_max), title_fg, bg, true);
    let elapsed = card.running_since.map(|t| fmt_elapsed(now().saturating_sub(t))).unwrap_or_default();
    let ew = UnicodeWidthStr::width(elapsed.as_str());
    let sub_end = if ew > 0 { x1 - ew - 2 } else { x1 - 1 };
    rows[1].text(text_x, &truncate(&card.subtitle, sub_end.saturating_sub(text_x)), if card.active { SUB } else { MUTED }, bg, false);
    if ew > 0 {
        rows[1].text(x1 - 1 - ew, &elapsed, card.status.unwrap_or(SUB), bg, false);
    }
}

/// The longest prefix of `s` that fits in `max` columns.
fn take_width(s: &str, max: usize) -> String {
    let mut out = String::new();
    let mut used = 0;
    for ch in s.chars() {
        let cw = ch.width().unwrap_or(0);
        if used + cw > max {
            break;
        }
        out.push(ch);
        used += cw;
    }
    out
}

// ── Pet ─────────────────────────────────────────────────────────────────────

/// Shared with the Hyper sidebar, which gets a GIF made from it by pet/build.py.
const SPRITE: &str = include_str!("../../../pet/sprite.txt");

struct Sprite {
    frames: Vec<Vec<Vec<Option<Rgb>>>>, // frame, row, column
    ticks_per_frame: u64,
}

fn sprite() -> &'static Sprite {
    static CELL: std::sync::OnceLock<Sprite> = std::sync::OnceLock::new();
    CELL.get_or_init(|| {
        let mut palette: BTreeMap<char, Rgb> = BTreeMap::new();
        let mut frames: Vec<Vec<Vec<Option<Rgb>>>> = Vec::new();
        let mut fps = 4u64;
        for line in SPRITE.lines() {
            if line.is_empty() || line.starts_with('#') {
                continue;
            }
            if line == "---" {
                frames.push(Vec::new());
            } else if let Some(frame) = frames.last_mut() {
                frame.push(line.chars().map(|c| palette.get(&c).copied()).collect());
            } else if let Some((key, val)) = line.split_once('=') {
                if key == "fps" {
                    fps = val.parse().unwrap_or(4).max(1);
                } else if let (Some(c), Some(rgb)) = (key.chars().next(), hex(val)) {
                    palette.insert(c, rgb);
                }
            }
        }
        let ticks_per_frame = ((1.0 / TICK) as u64 / fps).max(1);
        Sprite { frames, ticks_per_frame }
    })
}

fn hex(v: &str) -> Option<Rgb> {
    let v = v.strip_prefix('#')?;
    let n = u32::from_str_radix(v, 16).ok()?;
    Some(((n >> 16) as u8, (n >> 8) as u8, n as u8))
}

/// The current frame drawn with half blocks (two pixels per cell), centred.
fn pet_lines(w: usize, ticks: u64) -> Vec<Line> {
    let sp = sprite();
    if sp.frames.is_empty() {
        return Vec::new();
    }
    let frame = &sp.frames[(ticks / sp.ticks_per_frame) as usize % sp.frames.len()];
    let width = frame.iter().map(Vec::len).max().unwrap_or(0);
    if width + 2 > w {
        return Vec::new();
    }
    let x0 = (w - width) / 2;
    let px = |r: usize, c: usize| frame.get(r).and_then(|row| row.get(c)).copied().flatten();
    (0..(frame.len() + 1) / 2)
        .map(|cell_row| {
            let mut l = Line::blank(w);
            for c in 0..width {
                match (px(cell_row * 2, c), px(cell_row * 2 + 1, c)) {
                    (Some(t), Some(b)) => l.cell(x0 + c, "▀", t, b, false),
                    (Some(t), None) => l.cell(x0 + c, "▀", t, CLEAR, false),
                    (None, Some(b)) => l.cell(x0 + c, "▄", b, CLEAR, false),
                    (None, None) => {}
                }
            }
            l
        })
        .collect()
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

/// "◆ TITLE ─────────── ●"
fn section(w: usize, icon: &str, title: &str, dot: Rgb) -> Line {
    let mut l = Line::blank(w);
    l.text(2, icon, PURPLE, CLEAR, false);
    l.text(4, title, SUB, CLEAR, true);
    let from = 5 + UnicodeWidthStr::width(title);
    for c in from..w.saturating_sub(3) {
        l.cell(c, "─", DIM, CLEAR, false);
    }
    l.text(w - 2, "●", dot, CLEAR, false);
    l
}

/// "icon CPU ━━━━━━━╸────── 42%": a thin line bar with half-cell precision.
/// `high_is_bad` turns it yellow/red as it fills (CPU, RAM); otherwise it
/// turns yellow/red as it empties (battery).
fn meter(w: usize, icon: &str, label: &str, pct: Option<u8>, color: Rgb, suffix: Option<&str>, high_is_bad: bool) -> Line {
    let mut l = Line::blank(w);
    let p = pct.unwrap_or(0);
    let color = if high_is_bad {
        level(p, color)
    } else {
        match p {
            0..=20 => RED,
            21..=40 => YELLOW,
            _ => color,
        }
    };
    l.text(2, icon, color, CLEAR, false);
    l.text(4, label, SUB, CLEAR, false);
    let value = match (pct, suffix) {
        (Some(p), Some(s)) => format!("{}{}%", s, p),
        (Some(p), None) => format!("{}%", p),
        (None, _) => "—".to_string(),
    };
    let vw = UnicodeWidthStr::width(value.as_str());
    l.text(w - 1 - vw, &value, TEXT, CLEAR, true);
    let (x0, x1) = (8, w.saturating_sub(vw + 2));
    let width = x1.saturating_sub(x0);
    let halves = (p as usize * width * 2 + 50) / 100;
    for i in 0..width {
        let (ch, fg) = match halves.saturating_sub(i * 2) {
            0 => ("─", TRACK),
            1 => ("╸", color),
            _ => ("━", color),
        };
        l.cell(x0 + i, ch, fg, CLEAR, false);
    }
    l
}

/// Solid area chart from block elements, `height` rows tall, newest on the right.
fn area_graph(values: &[u8], width: usize, height: usize) -> Vec<Line> {
    const BLOCKS: [&str; 9] = [" ", "▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"];
    let mut rows: Vec<Line> = (0..height).map(|_| Line::blank(width + 3)).collect();
    let take = values.len().min(width);
    let offset = width - take;
    for c in 0..width {
        let x = 2 + c;
        if c < offset {
            rows[height - 1].cell(x, "▁", DIM, CLEAR, false); // baseline before data
            continue;
        }
        let v = values[values.len() - take + c - offset] as usize;
        let eighths = (v * height * 8 + 50) / 100;
        let eighths = eighths.max(1);
        let color = mix(PURPLE, BLUE, c as f32 / width.max(1) as f32);
        for r in 0..height {
            let from_bottom = height - 1 - r;
            let fill = eighths.saturating_sub(from_bottom * 8).min(8);
            if fill > 0 {
                rows[r].cell(x, BLOCKS[fill], color, CLEAR, false);
            }
        }
    }
    rows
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
            // "1 .M N... … path", "2 R. … path	orig", "? path"
            let mut it = line.split(' ');
            let kind = it.next().unwrap_or("");
            let (status, path) = match kind {
                "?" => ('?', line[2..].to_string()),
                "1" | "2" => {
                    let xy = it.next().unwrap_or("..");
                    let st = xy.chars().find(|c| *c != '.').unwrap_or('M');
                    let skip = if kind == "1" { 8 } else { 9 };
                    let path = line.splitn(skip + 1, ' ').nth(skip).unwrap_or("").split('\t').next().unwrap_or("").to_string();
                    (st, path)
                }
                _ => ('U', line.rsplit(' ').next().unwrap_or("").to_string()),
            };
            g.files.push((status, path));
        }
    }
    if g.branch.is_empty() { None } else { Some(g) }
}

/// "12 minutes ago" -> "12m", "3 hours ago" -> "3h", "2 weeks ago" -> "2w".
fn short_age(rel: &str) -> String {
    let mut it = rel.split_whitespace();
    let (Some(n), Some(unit)) = (it.next(), it.next()) else { return String::new() };
    let u = match unit.trim_end_matches(',') {
        u if u.starts_with("second") => "s",
        u if u.starts_with("minute") => "m",
        u if u.starts_with("hour") => "h",
        u if u.starts_with("day") => "d",
        u if u.starts_with("week") => "w",
        u if u.starts_with("month") => "mo",
        u if u.starts_with("year") => "y",
        _ => return rel.to_string(),
    };
    format!("{}{}", n, u)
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

#[derive(Clone)]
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
                Card { position: 1, active: false, title: "Project worktree cleanup".into(), subtitle: "in rihlati".into(), icon: "✳", icon_color: CLAUDE, status: Some(GREEN), running_since: Some(now() - 135), ..Default::default() },
            ],
            git: parse_git("# branch.head main\n# branch.ab +1 -0\n1 .M N... 100644 100644 100644 abc def src/main.rs\n? notes.txt\n1 A. N... 000000 100644 100644 abc def install.sh\n").map(|mut g| { g.last_subject = "Add Ghostty + zellij setup".into(); g.last_when = short_age("12 minutes ago"); g }),
            cpu: (0..64).map(|i| (30.0 + 25.0 * ((i as f32) / 5.0).sin() + ((i * 7) % 11) as f32) as u8).collect(),
            mem: Some(61),
            battery: Some((100, true)),
            shell: "zsh 5.9".into(),
            active_cwd: Some(PathBuf::from("/Users/me/work/mitch/php/abuauf")),
            home: "/Users/me".into(),
            ..Default::default()
        };
        st.hovered = Some(1);
        let mut buf = String::new();
        for l in st.draw_sidebar(38, 33) {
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
        assert_eq!(short_age("3 hours ago"), "3h");
        assert_eq!(short_age("1 year, 2 months ago"), "1y");
    }
}
