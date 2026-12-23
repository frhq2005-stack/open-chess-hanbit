//! Full UCI protocol parser and streaming line collector shared by
//! Stockfish, Reckless, and Fairy-Stockfish.

use std::collections::BTreeMap;

use hanbit_core::{PvLine, Score};

use crate::backend::SearchResult;

/// Parse a UCI `info` line into a `PvLine`, normalized to White's point of view.
/// Ignores `lowerbound` / `upperbound` fail-high/low lines just like `src/engine/info.ts`.
pub fn parse_info(line: &str, white_to_move: bool) -> Option<PvLine> {
    if !line.starts_with("info") {
        return None;
    }
    let tok: Vec<&str> = line.split_whitespace().collect();
    if tok.contains(&"lowerbound") || tok.contains(&"upperbound") {
        return None;
    }
    let get = |key: &str| -> Option<&str> {
        let idx = tok.iter().position(|&t| t == key)?;
        tok.get(idx + 1).copied()
    };

    let depth: u32 = get("depth")?.parse().ok()?;
    if depth == 0 {
        return None;
    }
    let multipv: u32 = get("multipv").and_then(|s| s.parse().ok()).unwrap_or(1);

    let score_idx = tok.iter().position(|&t| t == "score")?;
    let score_kind = *tok.get(score_idx + 1)?;
    let raw_val: i32 = tok.get(score_idx + 2)?.parse().ok()?;
    let sign = if white_to_move { 1 } else { -1 };
    let score = match score_kind {
        "mate" => Score::mate(raw_val * sign),
        "cp" => Score::cp(raw_val * sign),
        _ => return None,
    };

    let nodes = get("nodes").and_then(|s| s.parse().ok());
    let nps = get("nps").and_then(|s| s.parse().ok());

    let wdl = tok.iter().position(|&t| t == "wdl").and_then(|i| {
        let w = tok.get(i + 1)?.parse().ok()?;
        let d = tok.get(i + 2)?.parse().ok()?;
        let l = tok.get(i + 3)?.parse().ok()?;
        Some((w, d, l))
    });

    let pv: Vec<String> = tok
        .iter()
        .position(|&t| t == "pv")
        .map(|i| tok[i + 1..].iter().map(|s| (*s).to_string()).collect())
        .unwrap_or_default();

    if pv.is_empty() {
        return None;
    }

    Some(PvLine {
        multipv,
        depth,
        score,
        pv,
        nodes,
        nps,
        wdl,
    })
}

/// Extract move from `bestmove <move> [ponder <move>]`, or None on `(none)`.
pub fn bestmove_of(line: &str) -> Option<String> {
    if !line.starts_with("bestmove") {
        return None;
    }
    let mv = line.split_whitespace().nth(1)?;
    if mv == "(none)" || mv == "0000" {
        None
    } else {
        Some(mv.to_string())
    }
}

/// Accumulates MultiPV lines from a streaming UCI search.
#[derive(Debug)]
pub struct LineCollector {
    white_to_move: bool,
    target_multipv: u32,
    depth: u32,
    lines: BTreeMap<u32, PvLine>,
}

impl LineCollector {
    pub fn new(white_to_move: bool, target_multipv: u32) -> Self {
        Self {
            white_to_move,
            target_multipv: target_multipv.max(1),
            depth: 0,
            lines: BTreeMap::new(),
        }
    }

    /// Feed a single UCI output line.
    /// Returns `Some(bestmove_opt)` when the search ends (`bestmove` received).
    /// Calls `on_info` whenever a full depth iteration completes.
    pub fn take<F>(&mut self, line: &str, mut on_info: F) -> Option<Option<String>>
    where
        F: FnMut(&[PvLine], u32),
    {
        if line.starts_with("bestmove") {
            return Some(bestmove_of(line));
        }
        if let Some(parsed) = parse_info(line, self.white_to_move) {
            if parsed.multipv == 1 && parsed.depth > self.depth {
                self.depth = parsed.depth;
            }
            let emit = parsed.multipv == self.target_multipv || self.target_multipv == 1;
            self.lines.insert(parsed.multipv, parsed);
            if emit {
                let snapshot = self.sorted_lines();
                on_info(&snapshot, self.depth);
            }
        }
        None
    }

    pub fn sorted_lines(&self) -> Vec<PvLine> {
        self.lines.values().cloned().collect()
    }

    pub fn top_move(&self) -> Option<String> {
        self.lines.get(&1).and_then(|l| l.pv.first()).cloned()
    }

    pub fn into_result(self, bestmove: Option<String>, stopped: bool) -> SearchResult {
        SearchResult {
            bestmove,
            lines: self.lines.into_values().collect(),
            depth: self.depth,
            stopped,
        }
    }
}

/// Build the UCI `position` command preserving game history for repetition detection.
pub fn build_position_cmd(fen: &str, history: Option<(&str, &[String])>) -> String {
    if let Some((start_fen, moves)) = history {
        if !moves.is_empty() {
            return format!("position fen {start_fen} moves {}", moves.join(" "));
        }
    }
    format!("position fen {fen}")
}

/// Build the UCI `go` command.
pub fn build_go_cmd(depth: Option<u32>, movetime_ms: Option<u64>, nodes: Option<u64>) -> String {
    let mut parts = vec!["go".to_string()];
    if let Some(mt) = movetime_ms {
        parts.push("movetime".into());
        parts.push(mt.to_string());
    }
    if let Some(d) = depth {
        parts.push("depth".into());
        parts.push(d.to_string());
    }
    if let Some(n) = nodes {
        parts.push("nodes".into());
        parts.push(n.to_string());
    }
    if parts.len() == 1 {
        parts.push("infinite".into());
    }
    parts.join(" ")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_stockfish_and_reckless_info_lines() {
        let line = "info depth 18 seldepth 26 multipv 2 score cp -42 wdl 120 710 170 nodes 540210 nps 1850000 pv e2e4 e7e5 g1f3";
        let pv = parse_info(line, false).unwrap();
        assert_eq!(pv.multipv, 2);
        assert_eq!(pv.depth, 18);
        // Normalized to White POV: black-to-move -42 -> White +42
        assert_eq!(pv.score, Score::cp(42));
        assert_eq!(pv.nodes, Some(540_210));
        assert_eq!(pv.nps, Some(1_850_000));
        assert_eq!(pv.wdl, Some((120, 710, 170)));
        assert_eq!(pv.pv, vec!["e2e4", "e7e5", "g1f3"]);
    }

    #[test]
    fn ignores_bounds_and_extracts_bestmove() {
        let bound = "info depth 14 score cp 80 lowerbound pv d2d4";
        assert!(parse_info(bound, true).is_none());
        assert_eq!(bestmove_of("bestmove g1f3 ponder e7e5"), Some("g1f3".into()));
        assert_eq!(bestmove_of("bestmove (none)"), None);
    }
}
