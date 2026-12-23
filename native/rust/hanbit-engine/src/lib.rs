//! Unified native multi-engine UCI orchestrator for Hanbit Chess.
//!
//! Treats Stockfish, Reckless, and Fairy-Stockfish as first-class peers behind
//! the same `EngineBackend` trait, with:
//! - Proper generation-counted non-blocking `stop` (never kills workers mid-search)
//! - Full MultiPV / WDL / Nodes / NPS / History / Repetition UCI support
//! - Automatic Fairy-Stockfish fallback for variants & crowded material
//! - Thermal/battery-aware thread & hash budgeting
//! - Dual-engine Stockfish + Reckless consensus analysis
//! - Hybrid NNUE on-device asset verification

pub mod assets;
pub mod backend;
pub mod dual;
pub mod router;
pub mod uci;

pub use assets::{EngineAssetState, NnueAsset};
pub use backend::{
    EngineBackend, EngineCapabilities, EngineConfig, EngineError, EngineKind, SearchOptions,
    SearchResult, SubprocessUciEngine,
};
pub use dual::{DualAnalysisResult, DualEngineAnalyzer};
pub use router::{EngineMode, EngineRouter, HardwareBudget};
pub use uci::{bestmove_of, parse_info, LineCollector};
