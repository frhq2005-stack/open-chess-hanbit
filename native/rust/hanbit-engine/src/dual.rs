//! Dual-Engine Consensus Analyzer: runs Stockfish and Reckless alongside each other
//! so game review and deep analysis benefit from two independent ~3800+ NNUE engines.

use std::thread;

use hanbit_core::Score;

use crate::backend::{EngineBackend, EngineError, SearchOptions, SearchResult};

/// Disagreement threshold (in win%) worth highlighting to the player in Review/Analysis.
pub const CRITICAL_WIN_DELTA: f64 = 7.5;

#[derive(Debug, Clone, PartialEq)]
pub struct DualAnalysisResult {
    pub stockfish: SearchResult,
    pub reckless: SearchResult,
    /// Consensus score (depth-weighted blend of Stockfish & Reckless win%, converted back to cp).
    pub consensus_score: Score,
    /// True when both engines pick the exact same best UCI move.
    pub moves_agree: bool,
    /// Absolute difference between engines' White win% evaluations (0..100).
    pub win_delta: f64,
    /// True when engines materially disagree (signals a sharp/complex position!).
    pub is_critical_disagreement: bool,
}

impl DualAnalysisResult {
    pub fn combine(stockfish: SearchResult, reckless: SearchResult) -> Self {
        let sf_score = stockfish
            .lines
            .first()
            .map(|l| l.score)
            .unwrap_or_else(|| Score::cp(0));
        let rk_score = reckless
            .lines
            .first()
            .map(|l| l.score)
            .unwrap_or_else(|| Score::cp(0));

        let sf_win = sf_score.win_percent();
        let rk_win = rk_score.win_percent();
        let win_delta = (sf_win - rk_win).abs();

        // Depth-weighted consensus (floor weight at 1 so shallow searches still blend cleanly).
        let w_sf = (stockfish.depth.max(1)) as f64;
        let w_rk = (reckless.depth.max(1)) as f64;
        let consensus_win = (sf_win * w_sf + rk_win * w_rk) / (w_sf + w_rk);
        let consensus_score = if sf_score.mate.is_some() && rk_score.mate.is_some() {
            // If both find forced mate of the same sign, prefer the shorter mate.
            let sm = sf_score.mate.unwrap();
            let rm = rk_score.mate.unwrap();
            if sm.signum() == rm.signum() {
                Score::mate(if sm.abs() <= rm.abs() { sm } else { rm })
            } else {
                Score::from_win_percent(consensus_win)
            }
        } else {
            Score::from_win_percent(consensus_win)
        };

        let moves_agree = match (&stockfish.bestmove, &reckless.bestmove) {
            (Some(a), Some(b)) => a == b,
            _ => false,
        };

        Self {
            consensus_score,
            moves_agree,
            win_delta,
            is_critical_disagreement: !moves_agree && win_delta >= CRITICAL_WIN_DELTA,
            stockfish,
            reckless,
        }
    }
}

pub struct DualEngineAnalyzer;

impl DualEngineAnalyzer {
    /// Run Stockfish & Reckless concurrently on scoped threads, merging into a consensus result.
    pub fn analyze_parallel(
        stockfish: &mut dyn EngineBackend,
        reckless: &mut dyn EngineBackend,
        fen: &str,
        opts: &SearchOptions,
    ) -> Result<DualAnalysisResult, EngineError> {
        let sf_res;
        let rk_res;
        thread::scope(|s| {
            let h1 = s.spawn(|| stockfish.search(fen, opts, &mut |_, _| {}));
            let h2 = s.spawn(|| reckless.search(fen, opts, &mut |_, _| {}));
            let r1 = h1.join().map_err(|_| EngineError::Terminated)?;
            let r2 = h2.join().map_err(|_| EngineError::Terminated)?;
            Ok::<_, EngineError>((r1?, r2?))
        })
        .map(|(a, b)| {
            sf_res = a;
            rk_res = b;
            DualAnalysisResult::combine(sf_res, rk_res)
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use hanbit_core::PvLine;

    fn mock_result(best: &str, cp: i32, depth: u32) -> SearchResult {
        SearchResult {
            bestmove: Some(best.into()),
            lines: vec![PvLine {
                multipv: 1,
                depth,
                score: Score::cp(cp),
                pv: vec![best.into()],
                nodes: None,
                nps: None,
                wdl: None,
            }],
            depth,
            stopped: false,
        }
    }

    #[test]
    fn detects_agreement_and_critical_disagreement() {
        let agree = DualAnalysisResult::combine(
            mock_result("e2e4", 35, 20),
            mock_result("e2e4", 40, 18),
        );
        assert!(agree.moves_agree);
        assert!(!agree.is_critical_disagreement);

        let split = DualAnalysisResult::combine(
            mock_result("d4d5", 220, 20),
            mock_result("c2c4", -20, 20),
        );
        assert!(!split.moves_agree);
        assert!(split.is_critical_disagreement);
        assert!(split.win_delta > CRITICAL_WIN_DELTA);
    }
}
