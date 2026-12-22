//! Smart EngineRouter + mobile hardware/thermal budgeting.
//!
//! Decides cleanly between Stockfish, Reckless, and Fairy-Stockfish:
//! - Any non-standard variant -> Fairy-Stockfish automatically
//! - Any crowded/impossible material count -> Fairy-Stockfish automatically
//! - Strength-limited bot (< 3400 Elo) -> Stockfish (supports UCI_Elo/Skill)
//! - Maximum-strength / Reckless persona -> Reckless (with Stockfish fallback)
//! - Dual-Engine Consensus mode -> runs BOTH Stockfish & Reckless

use hanbit_core::position::standard_engine_takes;

use crate::backend::EngineKind;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum EngineMode {
    /// Default: Stockfish for standard chess, Fairy-Stockfish for variants/crowded.
    Auto,
    Stockfish,
    Reckless,
    /// Run Stockfish & Reckless together for consensus eval + disagreement flags.
    DualConsensus,
    FairyStockfish,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct HardwareBudget {
    pub total_threads: u32,
    pub total_hash_mb: u32,
    pub is_low_memory: bool,
    pub battery_saver: bool,
    pub thermal_throttled: bool,
}

impl HardwareBudget {
    /// Compute safe, battery-respecting defaults from device CPU cores & RAM.
    pub fn for_mobile(cpu_cores: u32, ram_mb: u32, battery_saver: bool, thermal_throttled: bool) -> Self {
        let is_low_memory = ram_mb <= 4096;
        let max_threads = (cpu_cores.saturating_sub(2)).clamp(1, 4);
        let total_threads = if battery_saver || thermal_throttled {
            1
        } else {
            max_threads
        };
        let total_hash_mb = if is_low_memory {
            32
        } else if battery_saver {
            64
        } else {
            128
        };
        Self {
            total_threads,
            total_hash_mb,
            is_low_memory,
            battery_saver,
            thermal_throttled,
        }
    }

    /// Split thread & hash budget cleanly when Stockfish + Reckless run concurrently.
    pub fn dual_split(self) -> ((u32, u32), (u32, u32)) {
        let t1 = (self.total_threads / 2).max(1);
        let t2 = (self.total_threads.saturating_sub(t1)).max(1);
        let h = (self.total_hash_mb / 2).max(16);
        ((t1, h), (t2, h))
    }
}

pub struct EngineRouter {
    pub mode: EngineMode,
    pub has_stockfish: bool,
    pub has_reckless: bool,
    pub has_fairy: bool,
}

impl EngineRouter {
    pub fn new(mode: EngineMode, has_stockfish: bool, has_reckless: bool, has_fairy: bool) -> Self {
        Self {
            mode,
            has_stockfish,
            has_reckless,
            has_fairy,
        }
    }

    /// Select the right engine(s) for a position, optional variant, and optional Elo limit.
    pub fn route(
        &self,
        fen: &str,
        variant: Option<&str>,
        elo_limit: Option<u32>,
    ) -> Vec<EngineKind> {
        let is_variant = variant.is_some_and(|v| v != "chess" && v != "standard");
        if is_variant || !standard_engine_takes(fen) {
            return if self.has_fairy {
                vec![EngineKind::FairyStockfish]
            } else {
                vec![]
            };
        }

        // Strength-limited bots require UCI_Elo/Skill (Stockfish supports 1320–3190).
        if elo_limit.is_some() && self.has_stockfish {
            return vec![EngineKind::Stockfish];
        }

        match self.mode {
            EngineMode::DualConsensus => {
                let mut v = Vec::new();
                if self.has_stockfish {
                    v.push(EngineKind::Stockfish);
                }
                if self.has_reckless {
                    v.push(EngineKind::Reckless);
                }
                if v.is_empty() && self.has_fairy {
                    v.push(EngineKind::FairyStockfish);
                }
                v
            }
            EngineMode::Reckless => {
                if self.has_reckless {
                    vec![EngineKind::Reckless]
                } else if self.has_stockfish {
                    vec![EngineKind::Stockfish]
                } else {
                    vec![]
                }
            }
            EngineMode::FairyStockfish => {
                if self.has_fairy {
                    vec![EngineKind::FairyStockfish]
                } else {
                    vec![]
                }
            }
            EngineMode::Auto | EngineMode::Stockfish => {
                if self.has_stockfish {
                    vec![EngineKind::Stockfish]
                } else if self.has_reckless {
                    vec![EngineKind::Reckless]
                } else if self.has_fairy {
                    vec![EngineKind::FairyStockfish]
                } else {
                    vec![]
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use hanbit_core::position::START_FEN;

    #[test]
    fn routes_variants_and_crowded_positions_to_fairy() {
        let router = EngineRouter::new(EngineMode::DualConsensus, true, true, true);
        assert_eq!(router.route(START_FEN, Some("atomic"), None), vec![EngineKind::FairyStockfish]);
        // 9 queens (one plus eight promotions) is material the standard engines take
        assert_eq!(
            router.route("QQQQQQQQ/Q7/8/8/8/8/8/4k2K w - - 0 1", None, None),
            vec![EngineKind::Stockfish, EngineKind::Reckless]
        );
        // one pawn beyond the promotions is not
        assert_eq!(
            router.route("QQQQQQQQ/Q7/8/8/8/8/P7/4k2K w - - 0 1", None, None),
            vec![EngineKind::FairyStockfish]
        );
    }

    #[test]
    fn routes_dual_consensus_and_elo_bots_correctly() {
        let router = EngineRouter::new(EngineMode::DualConsensus, true, true, true);
        assert_eq!(
            router.route(START_FEN, None, None),
            vec![EngineKind::Stockfish, EngineKind::Reckless]
        );
        assert_eq!(
            router.route(START_FEN, None, Some(1600)),
            vec![EngineKind::Stockfish]
        );
    }
}
