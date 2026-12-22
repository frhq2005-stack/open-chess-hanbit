//! Complete, pure-Rust standard chess rules & position engine.
//! Supports FEN parse/export, legal move generation (castling, en passant,
//! promotions, pin/check legality), UCI/SAN conversion, attack detection,
//! repetition EPD, terminal game-over checks, and Stockfish material guard.

use std::fmt;

use crate::types::{Color, Piece, PieceKind, Square};

pub const START_FEN: &str = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ChessError {
    InvalidFen(String),
    IllegalMove(String),
}

impl fmt::Display for ChessError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ChessError::InvalidFen(msg) => write!(f, "invalid FEN: {msg}"),
            ChessError::IllegalMove(msg) => write!(f, "illegal move: {msg}"),
        }
    }
}

impl std::error::Error for ChessError {}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Move {
    pub from: Square,
    pub to: Square,
    pub promotion: Option<PieceKind>,
    pub is_en_passant: bool,
    pub is_castling: bool,
}

impl Move {
    pub fn to_uci(self) -> String {
        let mut s = format!("{}{}", self.from, self.to);
        if let Some(p) = self.promotion {
            s.push(p.lower_char());
        }
        s
    }

    pub fn from_uci_basic(s: &str) -> Option<(Square, Square, Option<PieceKind>)> {
        let s = s.trim();
        if s.len() < 4 || s.len() > 5 {
            return None;
        }
        let from = Square::from_algebraic(&s[0..2])?;
        let to = Square::from_algebraic(&s[2..4])?;
        let promo = if s.len() == 5 {
            let p = PieceKind::from_char(s.as_bytes()[4] as char)?;
            match p {
                PieceKind::Queen | PieceKind::Rook | PieceKind::Bishop | PieceKind::Knight => Some(p),
                _ => return None,
            }
        } else {
            None
        };
        Some((from, to, promo))
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Position {
    squares: [Option<Piece>; 64],
    pub turn: Color,
    /// Bitmask: 1=K, 2=Q, 4=k, 8=q
    pub castling: u8,
    pub ep_square: Option<Square>,
    pub halfmove: u32,
    pub fullmove: u32,
}

impl Default for Position {
    fn default() -> Self {
        Self::startpos()
    }
}

impl Position {
    pub const CASTLE_WK: u8 = 1;
    pub const CASTLE_WQ: u8 = 2;
    pub const CASTLE_BK: u8 = 4;
    pub const CASTLE_BQ: u8 = 8;

    pub fn startpos() -> Self {
        Self::from_fen(START_FEN).expect("START_FEN is always valid")
    }

    pub fn from_fen(fen: &str) -> Result<Self, ChessError> {
        let parts: Vec<&str> = fen.split_whitespace().collect();
        if parts.len() < 2 {
            return Err(ChessError::InvalidFen("expected at least board and turn".into()));
        }
        let mut squares = [None; 64];
        let ranks: Vec<&str> = parts[0].split('/').collect();
        if ranks.len() != 8 {
            return Err(ChessError::InvalidFen("expected 8 ranks".into()));
        }
        for (ri, rank_str) in ranks.iter().enumerate() {
            let rank = (7 - ri) as u8;
            let mut file = 0u8;
            for ch in rank_str.chars() {
                if let Some(digit) = ch.to_digit(10) {
                    if digit == 0 || digit > 8 {
                        return Err(ChessError::InvalidFen(format!("bad empty count: {ch}")));
                    }
                    file += digit as u8;
                } else if let Some(piece) = Piece::from_char(ch) {
                    if file >= 8 {
                        return Err(ChessError::InvalidFen("rank overflow".into()));
                    }
                    squares[(rank * 8 + file) as usize] = Some(piece);
                    file += 1;
                } else {
                    return Err(ChessError::InvalidFen(format!("unexpected piece char: {ch}")));
                }
            }
            if file != 8 {
                return Err(ChessError::InvalidFen(format!("rank {rank} has {file} files")));
            }
        }
        let turn = Color::from_char(parts[1].chars().next().unwrap_or(' '))
            .ok_or_else(|| ChessError::InvalidFen(format!("bad side to move: {}", parts[1])))?;
        let mut castling = 0u8;
        if let Some(c_str) = parts.get(2) {
            if *c_str != "-" {
                for ch in c_str.chars() {
                    match ch {
                        'K' => castling |= Self::CASTLE_WK,
                        'Q' => castling |= Self::CASTLE_WQ,
                        'k' => castling |= Self::CASTLE_BK,
                        'q' => castling |= Self::CASTLE_BQ,
                        _ => {}
                    }
                }
            }
        }
        let ep_square = match parts.get(3).copied() {
            None | Some("-") => None,
            Some(s) => Square::from_algebraic(s),
        };
        let halfmove = parts.get(4).and_then(|s| s.parse().ok()).unwrap_or(0);
        let fullmove = parts.get(5).and_then(|s| s.parse().ok()).unwrap_or(1).max(1);

        Ok(Self {
            squares,
            turn,
            castling,
            ep_square,
            halfmove,
            fullmove,
        })
    }

    pub fn to_fen(&self) -> String {
        let mut out = String::with_capacity(80);
        for rank in (0..8u8).rev() {
            let mut empty = 0u8;
            for file in 0..8u8 {
                if let Some(p) = self.squares[(rank * 8 + file) as usize] {
                    if empty > 0 {
                        out.push((b'0' + empty) as char);
                        empty = 0;
                    }
                    out.push(p.to_char());
                } else {
                    empty += 1;
                }
            }
            if empty > 0 {
                out.push((b'0' + empty) as char);
            }
            if rank > 0 {
                out.push('/');
            }
        }
        out.push(' ');
        out.push(self.turn.as_char());
        out.push(' ');
        if self.castling == 0 {
            out.push('-');
        } else {
            if self.castling & Self::CASTLE_WK != 0 {
                out.push('K');
            }
            if self.castling & Self::CASTLE_WQ != 0 {
                out.push('Q');
            }
            if self.castling & Self::CASTLE_BK != 0 {
                out.push('k');
            }
            if self.castling & Self::CASTLE_BQ != 0 {
                out.push('q');
            }
        }
        out.push(' ');
        if let Some(ep) = self.ep_square {
            out.push_str(&ep.to_algebraic());
        } else {
            out.push('-');
        }
        out.push_str(&format!(" {} {}", self.halfmove, self.fullmove));
        out
    }

    /// Position identity for threefold repetition: placement, turn, castling, en passant.
    pub fn epd(&self) -> String {
        epd_of_fen(&self.to_fen())
    }

    pub fn get(&self, sq: Square) -> Option<Piece> {
        self.squares[sq.0 as usize]
    }

    pub fn king_square(&self, color: Color) -> Option<Square> {
        for idx in 0..64u8 {
            if let Some(p) = self.squares[idx as usize] {
                if p.color == color && p.kind == PieceKind::King {
                    return Some(Square(idx));
                }
            }
        }
        None
    }

    /// All squares occupied by pieces of `by` that attack `target`.
    pub fn attackers(&self, target: Square, by: Color) -> Vec<Square> {
        let mut out = Vec::new();
        let tf = target.file() as i8;
        let tr = target.rank() as i8;

        // Pawns attacking target
        let pawn_rank = tr + if by == Color::White { -1 } else { 1 };
        if (0..8).contains(&pawn_rank) {
            for df in [-1i8, 1] {
                let pf = tf + df;
                if (0..8).contains(&pf) {
                    let sq = Square((pawn_rank * 8 + pf) as u8);
                    if self.get(sq) == Some(Piece::new(by, PieceKind::Pawn)) {
                        out.push(sq);
                    }
                }
            }
        }

        // Knights
        const KNIGHT_DIRS: [(i8, i8); 8] = [
            (-2, -1), (-2, 1), (-1, -2), (-1, 2),
            (1, -2), (1, 2), (2, -1), (2, 1),
        ];
        for (df, dr) in KNIGHT_DIRS {
            let nf = tf + df;
            let nr = tr + dr;
            if (0..8).contains(&nf) && (0..8).contains(&nr) {
                let sq = Square((nr * 8 + nf) as u8);
                if self.get(sq) == Some(Piece::new(by, PieceKind::Knight)) {
                    out.push(sq);
                }
            }
        }

        // King
        for df in -1i8..=1 {
            for dr in -1i8..=1 {
                if df == 0 && dr == 0 {
                    continue;
                }
                let kf = tf + df;
                let kr = tr + dr;
                if (0..8).contains(&kf) && (0..8).contains(&kr) {
                    let sq = Square((kr * 8 + kf) as u8);
                    if self.get(sq) == Some(Piece::new(by, PieceKind::King)) {
                        out.push(sq);
                    }
                }
            }
        }

        // Orthogonal sliders (Rook / Queen)
        for (df, dr) in [(1, 0), (-1, 0), (0, 1), (0, -1)] {
            let mut f = tf + df;
            let mut r = tr + dr;
            while (0..8).contains(&f) && (0..8).contains(&r) {
                let sq = Square((r * 8 + f) as u8);
                if let Some(p) = self.get(sq) {
                    if p.color == by && matches!(p.kind, PieceKind::Rook | PieceKind::Queen) {
                        out.push(sq);
                    }
                    break;
                }
                f += df;
                r += dr;
            }
        }

        // Diagonal sliders (Bishop / Queen)
        for (df, dr) in [(1, 1), (1, -1), (-1, 1), (-1, -1)] {
            let mut f = tf + df;
            let mut r = tr + dr;
            while (0..8).contains(&f) && (0..8).contains(&r) {
                let sq = Square((r * 8 + f) as u8);
                if let Some(p) = self.get(sq) {
                    if p.color == by && matches!(p.kind, PieceKind::Bishop | PieceKind::Queen) {
                        out.push(sq);
                    }
                    break;
                }
                f += df;
                r += dr;
            }
        }

        out
    }

    pub fn is_square_attacked(&self, target: Square, by: Color) -> bool {
        !self.attackers(target, by).is_empty()
    }

    pub fn is_in_check(&self, color: Color) -> bool {
        self.king_square(color)
            .map(|ksq| self.is_square_attacked(ksq, color.other()))
            .unwrap_or(false)
    }

    pub fn apply_unchecked(&self, mv: Move) -> Position {
        let mut next = self.clone();
        let moved = next.squares[mv.from.0 as usize].take();
        let captured_non_ep = next.squares[mv.to.0 as usize];

        let placed = match (moved, mv.promotion) {
            (Some(p), Some(promo)) => Some(Piece::new(p.color, promo)),
            (other, _) => other,
        };
        next.squares[mv.to.0 as usize] = placed;

        if mv.is_en_passant {
            let cap_rank = mv.from.rank();
            let cap_sq = (cap_rank * 8 + mv.to.file()) as usize;
            next.squares[cap_sq] = None;
        }

        if mv.is_castling {
            let rank = mv.from.rank();
            if mv.to.file() == 6 {
                // Kingside
                let rook = next.squares[(rank * 8 + 7) as usize].take();
                next.squares[(rank * 8 + 5) as usize] = rook;
            } else if mv.to.file() == 2 {
                // Queenside
                let rook = next.squares[(rank * 8) as usize].take();
                next.squares[(rank * 8 + 3) as usize] = rook;
            }
        }

        // Update castling rights
        if let Some(p) = moved {
            if p.kind == PieceKind::King {
                match p.color {
                    Color::White => next.castling &= !(Self::CASTLE_WK | Self::CASTLE_WQ),
                    Color::Black => next.castling &= !(Self::CASTLE_BK | Self::CASTLE_BQ),
                }
            }
        }
        for sq in [mv.from.0, mv.to.0] {
            match sq {
                0 => next.castling &= !Self::CASTLE_WQ,
                7 => next.castling &= !Self::CASTLE_WK,
                56 => next.castling &= !Self::CASTLE_BQ,
                63 => next.castling &= !Self::CASTLE_BK,
                _ => {}
            }
        }

        // Update en passant square
        next.ep_square = None;
        if let Some(p) = moved {
            if p.kind == PieceKind::Pawn {
                let diff = (mv.to.rank() as i8) - (mv.from.rank() as i8);
                if diff.abs() == 2 {
                    let mid_rank = ((mv.from.rank() + mv.to.rank()) / 2) as u8;
                    next.ep_square = Some(Square(mid_rank * 8 + mv.from.file()));
                }
            }
        }

        // Update clocks
        let is_pawn = moved.map(|p| p.kind == PieceKind::Pawn).unwrap_or(false);
        if is_pawn || captured_non_ep.is_some() || mv.is_en_passant {
            next.halfmove = 0;
        } else {
            next.halfmove += 1;
        }
        if self.turn == Color::Black {
            next.fullmove += 1;
        }
        next.turn = self.turn.other();
        next
    }

    pub fn legal_moves(&self) -> Vec<Move> {
        let mut pseudo = Vec::with_capacity(40);
        let me = self.turn;
        let opp = me.other();

        for idx in 0..64u8 {
            let sq = Square(idx);
            let Some(piece) = self.squares[idx as usize] else {
                continue;
            };
            if piece.color != me {
                continue;
            }
            let f = sq.file() as i8;
            let r = sq.rank() as i8;

            match piece.kind {
                PieceKind::Pawn => {
                    let dir: i8 = if me == Color::White { 1 } else { -1 };
                    let start_rank: i8 = if me == Color::White { 1 } else { 6 };
                    let promo_rank: i8 = if me == Color::White { 7 } else { 0 };
                    let r1 = r + dir;
                    if (0..8).contains(&r1) {
                        let fwd = Square((r1 * 8 + f) as u8);
                        if self.get(fwd).is_none() {
                            if r1 == promo_rank {
                                for pk in [
                                    PieceKind::Queen,
                                    PieceKind::Rook,
                                    PieceKind::Bishop,
                                    PieceKind::Knight,
                                ] {
                                    pseudo.push(Move {
                                        from: sq,
                                        to: fwd,
                                        promotion: Some(pk),
                                        is_en_passant: false,
                                        is_castling: false,
                                    });
                                }
                            } else {
                                pseudo.push(Move {
                                    from: sq,
                                    to: fwd,
                                    promotion: None,
                                    is_en_passant: false,
                                    is_castling: false,
                                });
                                if r == start_rank {
                                    let fwd2 = Square(((r + 2 * dir) * 8 + f) as u8);
                                    if self.get(fwd2).is_none() {
                                        pseudo.push(Move {
                                            from: sq,
                                            to: fwd2,
                                            promotion: None,
                                            is_en_passant: false,
                                            is_castling: false,
                                        });
                                    }
                                }
                            }
                        }

                        for df in [-1i8, 1] {
                            let cf = f + df;
                            if !(0..8).contains(&cf) {
                                continue;
                            }
                            let cap = Square((r1 * 8 + cf) as u8);
                            if self.get(cap).map(|p| p.color == opp).unwrap_or(false) {
                                if r1 == promo_rank {
                                    for pk in [
                                        PieceKind::Queen,
                                        PieceKind::Rook,
                                        PieceKind::Bishop,
                                        PieceKind::Knight,
                                    ] {
                                        pseudo.push(Move {
                                            from: sq,
                                            to: cap,
                                            promotion: Some(pk),
                                            is_en_passant: false,
                                            is_castling: false,
                                        });
                                    }
                                } else {
                                    pseudo.push(Move {
                                        from: sq,
                                        to: cap,
                                        promotion: None,
                                        is_en_passant: false,
                                        is_castling: false,
                                    });
                                }
                            } else if self.ep_square == Some(cap) {
                                pseudo.push(Move {
                                    from: sq,
                                    to: cap,
                                    promotion: None,
                                    is_en_passant: true,
                                    is_castling: false,
                                });
                            }
                        }
                    }
                }
                PieceKind::Knight => {
                    for (df, dr) in [
                        (-2, -1), (-2, 1), (-1, -2), (-1, 2),
                        (1, -2), (1, 2), (2, -1), (2, 1),
                    ] {
                        let nf = f + df;
                        let nr = r + dr;
                        if (0..8).contains(&nf) && (0..8).contains(&nr) {
                            let to = Square((nr * 8 + nf) as u8);
                            if self.get(to).map(|p| p.color != me).unwrap_or(true) {
                                pseudo.push(Move {
                                    from: sq,
                                    to,
                                    promotion: None,
                                    is_en_passant: false,
                                    is_castling: false,
                                });
                            }
                        }
                    }
                }
                PieceKind::Bishop | PieceKind::Rook | PieceKind::Queen => {
                    let dirs: &[(i8, i8)] = match piece.kind {
                        PieceKind::Bishop => &[(1, 1), (1, -1), (-1, 1), (-1, -1)],
                        PieceKind::Rook => &[(1, 0), (-1, 0), (0, 1), (0, -1)],
                        PieceKind::Queen => &[
                            (1, 0), (-1, 0), (0, 1), (0, -1),
                            (1, 1), (1, -1), (-1, 1), (-1, -1),
                        ],
                        _ => unreachable!(),
                    };
                    for &(df, dr) in dirs {
                        let mut nf = f + df;
                        let mut nr = r + dr;
                        while (0..8).contains(&nf) && (0..8).contains(&nr) {
                            let to = Square((nr * 8 + nf) as u8);
                            match self.get(to) {
                                None => pseudo.push(Move {
                                    from: sq,
                                    to,
                                    promotion: None,
                                    is_en_passant: false,
                                    is_castling: false,
                                }),
                                Some(p) => {
                                    if p.color != me {
                                        pseudo.push(Move {
                                            from: sq,
                                            to,
                                            promotion: None,
                                            is_en_passant: false,
                                            is_castling: false,
                                        });
                                    }
                                    break;
                                }
                            }
                            nf += df;
                            nr += dr;
                        }
                    }
                }
                PieceKind::King => {
                    for df in -1i8..=1 {
                        for dr in -1i8..=1 {
                            if df == 0 && dr == 0 {
                                continue;
                            }
                            let nf = f + df;
                            let nr = r + dr;
                            if (0..8).contains(&nf) && (0..8).contains(&nr) {
                                let to = Square((nr * 8 + nf) as u8);
                                if self.get(to).map(|p| p.color != me).unwrap_or(true) {
                                    pseudo.push(Move {
                                        from: sq,
                                        to,
                                        promotion: None,
                                        is_en_passant: false,
                                        is_castling: false,
                                    });
                                }
                            }
                        }
                    }
                    // Castling (only when not currently in check)
                    let home_rank: u8 = if me == Color::White { 0 } else { 7 };
                    let king_home = Square(home_rank * 8 + 4);
                    if sq == king_home && !self.is_square_attacked(king_home, opp) {
                        let k_flag = if me == Color::White {
                            Self::CASTLE_WK
                        } else {
                            Self::CASTLE_BK
                        };
                        let q_flag = if me == Color::White {
                            Self::CASTLE_WQ
                        } else {
                            Self::CASTLE_BQ
                        };
                        if self.castling & k_flag != 0
                            && self.get(Square(home_rank * 8 + 5)).is_none()
                            && self.get(Square(home_rank * 8 + 6)).is_none()
                            && self.get(Square(home_rank * 8 + 7))
                                == Some(Piece::new(me, PieceKind::Rook))
                            && !self.is_square_attacked(Square(home_rank * 8 + 5), opp)
                            && !self.is_square_attacked(Square(home_rank * 8 + 6), opp)
                        {
                            pseudo.push(Move {
                                from: king_home,
                                to: Square(home_rank * 8 + 6),
                                promotion: None,
                                is_en_passant: false,
                                is_castling: true,
                            });
                        }
                        if self.castling & q_flag != 0
                            && self.get(Square(home_rank * 8 + 3)).is_none()
                            && self.get(Square(home_rank * 8 + 2)).is_none()
                            && self.get(Square(home_rank * 8 + 1)).is_none()
                            && self.get(Square(home_rank * 8))
                                == Some(Piece::new(me, PieceKind::Rook))
                            && !self.is_square_attacked(Square(home_rank * 8 + 3), opp)
                            && !self.is_square_attacked(Square(home_rank * 8 + 2), opp)
                        {
                            pseudo.push(Move {
                                from: king_home,
                                to: Square(home_rank * 8 + 2),
                                promotion: None,
                                is_en_passant: false,
                                is_castling: true,
                            });
                        }
                    }
                }
            }
        }

        pseudo
            .into_iter()
            .filter(|&mv| !self.apply_unchecked(mv).is_in_check(me))
            .collect()
    }

    pub fn play_uci(&self, uci: &str) -> Result<(Position, Move), ChessError> {
        let Some((from, to, promo)) = Move::from_uci_basic(uci) else {
            return Err(ChessError::IllegalMove(format!("malformed UCI: {uci}")));
        };
        let found = self
            .legal_moves()
            .into_iter()
            .find(|m| m.from == from && m.to == to && m.promotion == promo);
        match found {
            Some(mv) => Ok((self.apply_unchecked(mv), mv)),
            None => Err(ChessError::IllegalMove(format!(
                "move {uci} is illegal in {}",
                self.to_fen()
            ))),
        }
    }

    pub fn move_to_san(&self, mv: Move) -> String {
        let piece = match self.get(mv.from) {
            Some(p) => p,
            None => return mv.to_uci(),
        };
        let mut san = String::new();
        if mv.is_castling {
            san.push_str(if mv.to.file() == 6 { "O-O" } else { "O-O-O" });
        } else {
            let is_capture = self.get(mv.to).is_some() || mv.is_en_passant;
            if piece.kind == PieceKind::Pawn {
                if is_capture {
                    san.push((b'a' + mv.from.file()) as char);
                    san.push('x');
                }
            } else {
                san.push(piece.kind.lower_char().to_ascii_uppercase());
                // Disambiguation among legal moves of same piece kind to same destination.
                let peers: Vec<Move> = self
                    .legal_moves()
                    .into_iter()
                    .filter(|m| {
                        m.to == mv.to
                            && m.from != mv.from
                            && self.get(m.from).map(|p| p.kind) == Some(piece.kind)
                    })
                    .collect();
                if !peers.is_empty() {
                    let same_file = peers.iter().any(|m| m.from.file() == mv.from.file());
                    let same_rank = peers.iter().any(|m| m.from.rank() == mv.from.rank());
                    if !same_file {
                        san.push((b'a' + mv.from.file()) as char);
                    } else if !same_rank {
                        san.push((b'1' + mv.from.rank()) as char);
                    } else {
                        san.push_str(&mv.from.to_algebraic());
                    }
                }
                if is_capture {
                    san.push('x');
                }
            }
            san.push_str(&mv.to.to_algebraic());
            if let Some(promo) = mv.promotion {
                san.push('=');
                san.push(promo.lower_char().to_ascii_uppercase());
            }
        }
        let after = self.apply_unchecked(mv);
        if after.is_in_check(after.turn) {
            if after.legal_moves().is_empty() {
                san.push('#');
            } else {
                san.push('+');
            }
        }
        san
    }

    pub fn play_san(&self, san_raw: &str) -> Result<(Position, Move, String), ChessError> {
        let target = san_raw
            .trim()
            .trim_end_matches(['+', '#', '!', '?'])
            .replace("0-0-0", "O-O-O")
            .replace("0-0", "O-O");
        for mv in self.legal_moves() {
            let rendered = self.move_to_san(mv);
            let bare = rendered.trim_end_matches(['+', '#']);
            if bare == target || rendered == san_raw.trim() {
                return Ok((self.apply_unchecked(mv), mv, rendered));
            }
        }
        Err(ChessError::IllegalMove(format!(
            "SAN '{san_raw}' not legal in {}",
            self.to_fen()
        )))
    }

    pub fn is_checkmate(&self) -> bool {
        self.is_in_check(self.turn) && self.legal_moves().is_empty()
    }

    pub fn is_stalemate(&self) -> bool {
        !self.is_in_check(self.turn) && self.legal_moves().is_empty()
    }

    pub fn is_insufficient_material(&self) -> bool {
        let mut pawns = 0;
        let mut rooks = 0;
        let mut queens = 0;
        let mut bishops = Vec::new();
        let mut knights = 0;
        for idx in 0..64u8 {
            if let Some(p) = self.squares[idx as usize] {
                match p.kind {
                    PieceKind::Pawn => pawns += 1,
                    PieceKind::Rook => rooks += 1,
                    PieceKind::Queen => queens += 1,
                    PieceKind::Knight => knights += 1,
                    PieceKind::Bishop => {
                        let sq = Square(idx);
                        bishops.push((sq.file() + sq.rank()) % 2);
                    }
                    PieceKind::King => {}
                }
            }
        }
        if pawns > 0 || rooks > 0 || queens > 0 {
            return false;
        }
        let minors = knights + bishops.len();
        if minors <= 1 {
            return true;
        }
        if knights == 0 && !bishops.is_empty() {
            let first = bishops[0];
            return bishops.iter().all(|&c| c == first);
        }
        false
    }

    /// True if `uci` leaves the moved piece en prise (matches `isSacrifice` in `classify.ts`).
    pub fn is_sacrifice(&self, uci: &str) -> bool {
        let Some((_from, to, _promo)) = Move::from_uci_basic(uci) else {
            return false;
        };
        let captured = self.get(to);
        let Ok((after, mv)) = self.play_uci(uci) else {
            return false;
        };
        let Some(piece) = after.get(mv.to) else {
            return false;
        };
        if matches!(piece.kind, PieceKind::Pawn | PieceKind::King) {
            return false;
        }
        let value = if mv.promotion.is_some() {
            PieceKind::Pawn.value()
        } else {
            piece.kind.value()
        };
        let gained = captured.map(|p| p.kind.value()).unwrap_or(0);
        // Legal captures by opponent only (pinned attackers cannot capture).
        let attackers: Vec<Square> = after
            .legal_moves()
            .into_iter()
            .filter(|m| m.to == mv.to)
            .map(|m| m.from)
            .collect();
        if attackers.is_empty() {
            return false;
        }
        let defenders = after.attackers(mv.to, self.turn);
        let cheapest = attackers
            .iter()
            .filter_map(|&sq| after.get(sq).map(|p| p.kind.value()))
            .filter(|&v| v > 0)
            .min()
            .unwrap_or(100);
        let net_loss = value - gained;
        net_loss >= 2 && (defenders.is_empty() || cheapest < value)
    }

    /// Material balance from White's POV (standard values 1/3/3/5/9).
    pub fn material_balance(&self) -> i32 {
        let mut sum = 0;
        for sq in self.squares.iter().flatten() {
            let v = sq.kind.value();
            sum += if sq.color == Color::White { v } else { -v };
        }
        sum
    }
}

/// First four FEN fields — identity key for threefold repetition.
pub fn epd_of_fen(fen: &str) -> String {
    fen.split_whitespace().take(4).collect::<Vec<_>>().join(" ")
}

/// Exact port of `src/engine/material.ts:stockfishTakes`.
/// Stockfish & Reckless refuse impossible material counts (e.g. >32 pieces or
/// >8 pawns + promoted pieces per side); those route automatically to Fairy-Stockfish.
pub fn standard_engine_takes(fen: &str) -> bool {
    let Some(board) = fen.split_whitespace().next() else {
        return false;
    };
    let mut counts = [0i32; 128];
    let mut total = 0i32;
    for b in board.bytes() {
        if b.is_ascii_alphabetic() {
            counts[b as usize] += 1;
            total += 1;
        }
    }
    if total > 32 {
        return false;
    }
    for white in [true, false] {
        let n = |ch: u8| -> i32 {
            let idx = if white {
                ch.to_ascii_uppercase()
            } else {
                ch.to_ascii_lowercase()
            };
            counts[idx as usize]
        };
        let promoted = (n(b'q') - 1).max(0)
            + (n(b'r') - 2).max(0)
            + (n(b'b') - 2).max(0)
            + (n(b'n') - 2).max(0);
        if n(b'p') + promoted > 8 {
            return false;
        }
    }
    true
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn startpos_has_20_legal_moves() {
        let pos = Position::startpos();
        assert_eq!(pos.legal_moves().len(), 20);
        assert_eq!(pos.to_fen(), START_FEN);
    }

    #[test]
    fn fools_mate_is_checkmate() {
        let pos = Position::startpos();
        let (pos, _, _) = pos.play_san("f3").unwrap();
        let (pos, _, _) = pos.play_san("e5").unwrap();
        let (pos, _, _) = pos.play_san("g4").unwrap();
        let (pos, _, san) = pos.play_san("Qh4").unwrap();
        assert_eq!(san, "Qh4#");
        assert!(pos.is_checkmate());
    }

    #[test]
    fn castling_and_en_passant_work() {
        let pos = Position::from_fen("r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1").unwrap();
        let (pos, _, san) = pos.play_san("O-O").unwrap();
        assert_eq!(san, "O-O");
        assert_eq!(pos.get(Square::from_algebraic("g1").unwrap()).unwrap().kind, PieceKind::King);
        assert_eq!(pos.get(Square::from_algebraic("f1").unwrap()).unwrap().kind, PieceKind::Rook);

        let ep = Position::from_fen("rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2").unwrap();
        let (after, _, san) = ep.play_san("exd6").unwrap();
        assert_eq!(san, "exd6");
        assert!(after.get(Square::from_algebraic("d5").unwrap()).is_none());
    }

    #[test]
    fn crowded_position_routes_away_from_standard_engine() {
        assert!(standard_engine_takes(START_FEN));
        // 9 queens is reachable: one queen plus eight promotions (stockfishTakes in material.ts says so)
        assert!(standard_engine_takes("QQQQQQQQ/Q7/8/8/8/8/8/4k2K w - - 0 1"));
        // ...but a pawn more than the promotions allow is not
        assert!(!standard_engine_takes("QQQQQQQQ/Q7/8/8/8/8/P7/4k2K w - - 0 1"));
    }
}
