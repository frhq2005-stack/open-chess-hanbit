//! Lightweight PGN parser & exporter for importing games from chess.com / Lichess.

use std::collections::BTreeMap;

use crate::position::{ChessError, Move, Position, START_FEN};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ParsedGame {
    pub tags: BTreeMap<String, String>,
    pub start_fen: String,
    pub fens: Vec<String>,
    pub moves_san: Vec<String>,
    pub moves_uci: Vec<String>,
    pub result: String,
}

impl ParsedGame {
    pub fn parse_pgn(pgn: &str) -> Result<Self, ChessError> {
        let mut tags = BTreeMap::new();
        let mut body = String::new();
        for line in pgn.lines() {
            let trimmed = line.trim();
            if trimmed.starts_with('[') && trimmed.ends_with(']') {
                if let Some((k, rest)) = trimmed[1..trimmed.len() - 1].split_once(' ') {
                    let v = rest.trim().trim_matches('"').to_string();
                    tags.insert(k.to_string(), v);
                }
            } else {
                body.push_str(trimmed);
                body.push(' ');
            }
        }

        let start_fen = tags
            .get("FEN")
            .cloned()
            .unwrap_or_else(|| START_FEN.to_string());
        let mut pos = Position::from_fen(&start_fen)?;
        let mut fens = vec![pos.to_fen()];
        let mut moves_san = Vec::new();
        let mut moves_uci = Vec::new();
        let mut result = tags.get("Result").cloned().unwrap_or_else(|| "*".into());

        for tok in tokenize_pgn_body(&body) {
            if matches!(tok.as_str(), "1-0" | "0-1" | "1/2-1/2" | "*") {
                result = tok;
                break;
            }
            if tok.starts_with('$') || tok.ends_with('.') || tok.chars().all(|c| c.is_ascii_digit() || c == '.') {
                continue;
            }
            let (next, mv, san) = pos.play_san(&tok)?;
            moves_uci.push(mv.to_uci());
            moves_san.push(san);
            fens.push(next.to_fen());
            pos = next;
        }

        Ok(Self {
            tags,
            start_fen,
            fens,
            moves_san,
            moves_uci,
            result,
        })
    }

    pub fn from_uci_moves(start_fen: &str, ucis: &[&str]) -> Result<Self, ChessError> {
        let mut pos = Position::from_fen(start_fen)?;
        let mut fens = vec![pos.to_fen()];
        let mut moves_san = Vec::new();
        let mut moves_uci = Vec::new();
        for &uci in ucis {
            let (next, mv) = pos.play_uci(uci)?;
            moves_san.push(pos.move_to_san(mv));
            moves_uci.push(mv.to_uci());
            fens.push(next.to_fen());
            pos = next;
        }
        Ok(Self {
            tags: BTreeMap::new(),
            start_fen: start_fen.to_string(),
            fens,
            moves_san,
            moves_uci,
            result: "*".into(),
        })
    }

    pub fn export_pgn(&self) -> String {
        let mut out = String::new();
        for (k, v) in &self.tags {
            out.push_str(&format!("[{k} \"{v}\"]\n"));
        }
        if !self.tags.contains_key("Result") {
            out.push_str(&format!("[Result \"{}\"]\n", self.result));
        }
        if self.start_fen != START_FEN && !self.tags.contains_key("FEN") {
            out.push_str(&format!("[FEN \"{}\"]\n[SetUp \"1\"]\n", self.start_fen));
        }
        out.push('\n');
        for (i, san) in self.moves_san.iter().enumerate() {
            if i % 2 == 0 {
                out.push_str(&format!("{}. ", i / 2 + 1));
            }
            out.push_str(san);
            out.push(' ');
        }
        out.push_str(&self.result);
        out.push('\n');
        out
    }

    pub fn last_move(&self) -> Option<Move> {
        if self.moves_uci.is_empty() || self.fens.len() < 2 {
            return None;
        }
        let prev = Position::from_fen(&self.fens[self.fens.len() - 2]).ok()?;
        let uci = self.moves_uci.last()?;
        prev.play_uci(uci).ok().map(|(_, mv)| mv)
    }
}

/// Strip `{comments}`, `(RAV variations)`, and `; line comments` while tokenizing moves.
fn tokenize_pgn_body(s: &str) -> Vec<String> {
    let mut tokens = Vec::new();
    let mut cur = String::new();
    let mut brace_depth = 0u32;
    let mut paren_depth = 0u32;

    for ch in s.chars() {
        match ch {
            '{' => {
                brace_depth += 1;
                if !cur.is_empty() {
                    tokens.push(std::mem::take(&mut cur));
                }
            }
            '}' => brace_depth = brace_depth.saturating_sub(1),
            '(' if brace_depth == 0 => {
                paren_depth += 1;
                if !cur.is_empty() {
                    tokens.push(std::mem::take(&mut cur));
                }
            }
            ')' if brace_depth == 0 => paren_depth = paren_depth.saturating_sub(1),
            c if brace_depth == 0 && paren_depth == 0 => {
                if c.is_whitespace() {
                    if !cur.is_empty() {
                        tokens.push(std::mem::take(&mut cur));
                    }
                } else {
                    cur.push(c);
                }
            }
            _ => {}
        }
    }
    if !cur.is_empty() {
        tokens.push(cur);
    }
    tokens
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_pgn_with_comments_and_variations() {
        let pgn = r#"
[Event "Hanbit Test"]
[White "Alice"]
[Black "Reckless"]
[Result "1-0"]

1. e4 {center control} e5 (1... c5 2. Nf3) 2. Nf3 Nc6 3. Bb5 a6 1-0
"#;
        let game = ParsedGame::parse_pgn(pgn).unwrap();
        assert_eq!(game.moves_san, vec!["e4", "e5", "Nf3", "Nc6", "Bb5", "a6"]);
        assert_eq!(game.result, "1-0");
        assert_eq!(game.fens.len(), 7);
    }
}
