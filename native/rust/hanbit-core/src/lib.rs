//! Hanbit Core — pure-Rust chess rules, review classification, ratings,
//! openings, puzzles, and local-first sync models.
//!
//! Zero external runtime dependencies: compiles fast on Android ARM64, iOS,
//! Desktop, and WASM, and stays trivial to audit and extend.

pub mod openings;
pub mod pgn;
pub mod position;
pub mod puzzles;
pub mod rating;
pub mod review;
pub mod sync;
pub mod types;

pub use position::{ChessError, Move, Position};
pub use review::{
    classify_moves, count_qualities, game_accuracy, move_accuracy, repetition_draws,
    retry_accepted, terminal_score, GradeFrom,
};
pub use types::{
    Color, MoveReview, Piece, PieceKind, PositionEval, PvLine, Quality, Score, Square,
};
