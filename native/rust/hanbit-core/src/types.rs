//! Core value types shared across chess logic, engine orchestration, and FFI.

use std::fmt;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Color {
    White,
    Black,
}

impl Color {
    pub const fn other(self) -> Self {
        match self {
            Color::White => Color::Black,
            Color::Black => Color::White,
        }
    }

    pub const fn as_char(self) -> char {
        match self {
            Color::White => 'w',
            Color::Black => 'b',
        }
    }

    pub const fn from_char(c: char) -> Option<Self> {
        match c {
            'w' | 'W' => Some(Color::White),
            'b' | 'B' => Some(Color::Black),
            _ => None,
        }
    }

    pub const fn sign(self) -> f64 {
        match self {
            Color::White => 1.0,
            Color::Black => -1.0,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum PieceKind {
    Pawn,
    Knight,
    Bishop,
    Rook,
    Queen,
    King,
}

impl PieceKind {
    pub const fn value(self) -> i32 {
        match self {
            PieceKind::Pawn => 1,
            PieceKind::Knight => 3,
            PieceKind::Bishop => 3,
            PieceKind::Rook => 5,
            PieceKind::Queen => 9,
            PieceKind::King => 0,
        }
    }

    pub const fn lower_char(self) -> char {
        match self {
            PieceKind::Pawn => 'p',
            PieceKind::Knight => 'n',
            PieceKind::Bishop => 'b',
            PieceKind::Rook => 'r',
            PieceKind::Queen => 'q',
            PieceKind::King => 'k',
        }
    }

    pub const fn from_char(c: char) -> Option<Self> {
        match c.to_ascii_lowercase() {
            'p' => Some(PieceKind::Pawn),
            'n' => Some(PieceKind::Knight),
            'b' => Some(PieceKind::Bishop),
            'r' => Some(PieceKind::Rook),
            'q' => Some(PieceKind::Queen),
            'k' => Some(PieceKind::King),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct Piece {
    pub color: Color,
    pub kind: PieceKind,
}

impl Piece {
    pub const fn new(color: Color, kind: PieceKind) -> Self {
        Self { color, kind }
    }

    pub const fn to_char(self) -> char {
        let ch = self.kind.lower_char();
        match self.color {
            Color::White => ch.to_ascii_uppercase(),
            Color::Black => ch,
        }
    }

    pub const fn from_char(c: char) -> Option<Self> {
        let kind = match PieceKind::from_char(c) {
            Some(k) => k,
            None => return None,
        };
        let color = if c.is_ascii_uppercase() {
            Color::White
        } else {
            Color::Black
        };
        Some(Self { color, kind })
    }
}

/// Square index 0..64: a1 = 0, h1 = 7, a8 = 56, h8 = 63.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub struct Square(pub u8);

impl Square {
    pub const fn from_file_rank(file: u8, rank: u8) -> Option<Self> {
        if file < 8 && rank < 8 {
            Some(Self(rank * 8 + file))
        } else {
            None
        }
    }

    pub const fn file(self) -> u8 {
        self.0 & 7
    }

    pub const fn rank(self) -> u8 {
        self.0 >> 3
    }

    pub fn from_algebraic(s: &str) -> Option<Self> {
        let b = s.as_bytes();
        if b.len() != 2 {
            return None;
        }
        let file = b[0].wrapping_sub(b'a');
        let rank = b[1].wrapping_sub(b'1');
        Self::from_file_rank(file, rank)
    }

    pub fn to_algebraic(self) -> String {
        let mut s = String::with_capacity(2);
        s.push((b'a' + self.file()) as char);
        s.push((b'1' + self.rank()) as char);
        s
    }
}

impl fmt::Display for Square {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.to_algebraic())
    }
}

/// Evaluation score normalized to White's point of view.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Score {
    /// Centipawns from White's POV. For mate scores, optional sign tie-breaker when mate == 0.
    pub cp: Option<i32>,
    /// Mate in N from White's POV (positive: White mates, negative: Black mates).
    pub mate: Option<i32>,
}

impl Score {
    pub const fn cp(v: i32) -> Self {
        Self { cp: Some(v), mate: None }
    }

    pub const fn mate(n: i32) -> Self {
        Self { cp: None, mate: Some(n) }
    }

    pub const fn checkmate_for(side_to_move: Color) -> Self {
        // The side to move is mated.
        let cp = match side_to_move {
            Color::White => -1,
            Color::Black => 1,
        };
        Self { cp: Some(cp), mate: Some(0) }
    }

    /// Lichess win probability (0..100) from White's point of view.
    pub fn win_percent(self) -> f64 {
        if let Some(m) = self.mate {
            let white_mates = m > 0 || (m == 0 && self.cp.unwrap_or(0) > 0);
            return if white_mates { 100.0 } else { 0.0 };
        }
        let cp = self.cp.unwrap_or(0).clamp(-1000, 1000) as f64;
        50.0 + 50.0 * (2.0 / (1.0 + (-0.003_682_08 * cp).exp()) - 1.0)
    }

    /// Inverse of win_percent for positions stored only as win%.
    pub fn from_win_percent(win: f64) -> Self {
        let w = win.clamp(0.01, 99.99) / 100.0;
        let cp = (-(1.0 / w - 1.0).ln() / 0.003_682_08).round() as i32;
        Self::cp(cp)
    }

    /// Format score cleanly matching open-chess-hanbit conventions (`+1.2`, `-M3`, `0.0`, `#`).
    pub fn format_display(self) -> String {
        if let Some(m) = self.mate {
            if m == 0 {
                return "#".to_string();
            }
            return if m > 0 {
                format!("M{m}")
            } else {
                format!("-M{}", m.abs())
            };
        }
        let v = self.cp.unwrap_or(0) as f64 / 100.0;
        let digits = if v.abs() >= 9.95 { 0 } else { 1 };
        let abs_text = format!("{:.*}", digits, v.abs());
        if abs_text.parse::<f64>().unwrap_or(0.0) == 0.0 {
            return "0.0".to_string();
        }
        if v > 0.0 {
            format!("+{abs_text}")
        } else {
            format!("-{abs_text}")
        }
    }

    /// Centipawn-equivalent from `color`'s perspective (mates exceed any material count).
    pub fn mover_cp(self, color: Color) -> i32 {
        let sign = match color {
            Color::White => 1,
            Color::Black => -1,
        };
        if let Some(m) = self.mate {
            let white_mates = m > 0 || (m == 0 && self.cp.unwrap_or(0) > 0);
            let dir = if white_mates { 1 } else { -1 };
            return dir * sign * (10_000 - m.abs() * 10);
        }
        sign * self.cp.unwrap_or(0)
    }
}

/// One Principal Variation line reported by a UCI engine.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PvLine {
    pub multipv: u32,
    pub depth: u32,
    pub score: Score,
    pub pv: Vec<String>,
    pub nodes: Option<u64>,
    pub nps: Option<u64>,
    pub wdl: Option<(u32, u32, u32)>,
}

/// Move quality grades — matches `src/chess/quality.ts`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Quality {
    Brilliant,
    Great,
    Best,
    Excellent,
    Good,
    Book,
    Inaccuracy,
    Mistake,
    Miss,
    Blunder,
    Forced,
}

impl Quality {
    pub const ALL_SUMMARY: [Quality; 10] = [
        Quality::Brilliant,
        Quality::Great,
        Quality::Best,
        Quality::Excellent,
        Quality::Good,
        Quality::Book,
        Quality::Inaccuracy,
        Quality::Mistake,
        Quality::Miss,
        Quality::Blunder,
    ];

    pub const ALL: [Quality; 11] = [
        Quality::Brilliant,
        Quality::Great,
        Quality::Best,
        Quality::Excellent,
        Quality::Good,
        Quality::Book,
        Quality::Inaccuracy,
        Quality::Mistake,
        Quality::Miss,
        Quality::Blunder,
        Quality::Forced,
    ];

    pub const fn as_str(self) -> &'static str {
        match self {
            Quality::Brilliant => "brilliant",
            Quality::Great => "great",
            Quality::Best => "best",
            Quality::Excellent => "excellent",
            Quality::Good => "good",
            Quality::Book => "book",
            Quality::Inaccuracy => "inaccuracy",
            Quality::Mistake => "mistake",
            Quality::Miss => "miss",
            Quality::Blunder => "blunder",
            Quality::Forced => "forced",
        }
    }

    pub const fn symbol(self) -> Option<&'static str> {
        match self {
            Quality::Brilliant => Some("!!"),
            Quality::Great => Some("!"),
            Quality::Inaccuracy => Some("?!"),
            Quality::Mistake => Some("?"),
            Quality::Blunder => Some("??"),
            _ => None,
        }
    }

    pub const fn is_best_like(self) -> bool {
        matches!(
            self,
            Quality::Best | Quality::Book | Quality::Forced | Quality::Brilliant | Quality::Great
        )
    }

    pub const fn is_bad(self) -> bool {
        matches!(
            self,
            Quality::Inaccuracy | Quality::Mistake | Quality::Miss | Quality::Blunder
        )
    }

    pub const fn is_key(self) -> bool {
        matches!(
            self,
            Quality::Brilliant | Quality::Great | Quality::Miss | Quality::Mistake | Quality::Blunder
        )
    }
}

#[derive(Debug, Clone, PartialEq)]
pub struct PositionEval {
    pub fen: String,
    pub lines: Vec<PvLine>,
    pub score: Score,
}

#[derive(Debug, Clone, PartialEq)]
pub struct MoveReview {
    pub ply: u32,
    pub san: String,
    pub uci: String,
    pub color: Color,
    pub quality: Quality,
    pub loss: f64,
    pub accuracy: f64,
    pub best_uci: Option<String>,
    pub best_san: Option<String>,
    pub score_after: Score,
}
