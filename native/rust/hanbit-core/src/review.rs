//! Exact Rust port of `src/features/review/classify.ts` — Lichess win%,
//! accuracy, volatility-weighted + harmonic game accuracy, saturated quality,
//! missed mate, sacrifice detection, brilliant/great/miss/blunder grading.

use std::collections::HashMap;

use crate::position::{epd_of_fen, Position};
use crate::types::{Color, MoveReview, PositionEval, Quality, Score};

const MISSED_MATE_MAX: i32 = 5;
pub const MIN_RATED_MOVES: usize = 10;

pub fn terminal_score(fen: &str) -> Option<Score> {
    let pos = Position::from_fen(fen).ok()?;
    if pos.is_checkmate() {
        return Some(Score::checkmate_for(pos.turn));
    }
    if pos.is_stalemate() || pos.is_insufficient_material() {
        return Some(Score::cp(0));
    }
    None
}

pub fn repetition_draws(fens: &[String]) -> Vec<bool> {
    let mut seen: HashMap<String, u32> = HashMap::new();
    fens.iter()
        .map(|f| {
            let key = epd_of_fen(f);
            let n = seen.entry(key).or_insert(0);
            *n += 1;
            *n >= 3
        })
        .collect()
}

pub fn move_accuracy(win_before: f64, win_after: f64) -> f64 {
    if win_after >= win_before {
        return 100.0;
    }
    let raw = 103.166_810_071_164_9 * (-0.043_544_153_867_539_51 * (win_before - win_after)).exp()
        - 3.166_924_740_191_411;
    (raw + 1.0).clamp(0.0, 100.0)
}

fn stdev(xs: &[f64]) -> f64 {
    let m = xs.iter().sum::<f64>() / xs.len() as f64;
    (xs.iter().map(|x| (x - m).powi(2)).sum::<f64>() / xs.len() as f64).sqrt()
}

pub fn game_accuracy(white_wins: &[f64], first_mover: Color) -> (f64, f64) {
    let n = white_wins.len().saturating_sub(1);
    if n < 1 {
        return (100.0, 100.0);
    }
    let window_size = (n / 10).clamp(2, 8);
    let mut weights = Vec::with_capacity(n);
    for i in 0..n {
        let start = i.min(n.saturating_sub(window_size));
        let end = (start + window_size + 1).min(white_wins.len());
        weights.push(stdev(&white_wins[start..end]).clamp(0.5, 12.0));
    }

    let (mut w_acc, mut w_wt) = (Vec::new(), Vec::new());
    let (mut b_acc, mut b_wt) = (Vec::new(), Vec::new());
    for i in 0..n {
        let is_white = (i % 2 == 0) == (first_mover == Color::White);
        let before = if is_white { white_wins[i] } else { 100.0 - white_wins[i] };
        let after = if is_white {
            white_wins[i + 1]
        } else {
            100.0 - white_wins[i + 1]
        };
        let a = move_accuracy(before, after);
        if is_white {
            w_acc.push(a);
            w_wt.push(weights[i]);
        } else {
            b_acc.push(a);
            b_wt.push(weights[i]);
        }
    }

    let combine = |acc: &[f64], wt: &[f64]| -> f64 {
        if acc.is_empty() {
            return 100.0;
        }
        let wsum: f64 = wt.iter().sum();
        let weighted: f64 = acc.iter().zip(wt).map(|(a, w)| a * w).sum::<f64>() / wsum;
        let harmonic = acc.len() as f64 / acc.iter().map(|a| 1.0 / a.max(1.0)).sum::<f64>();
        (weighted + harmonic) / 2.0
    };
    (combine(&w_acc, &w_wt), combine(&b_acc, &b_wt))
}

fn saturated_quality(before: Score, after: Score, color: Color) -> Quality {
    let sign = match color {
        Color::White => 1,
        Color::Black => -1,
    };
    let mate_before = before.mate.map(|m| m * sign);
    let mate_after = after.mate.map(|m| m * sign);
    if let (Some(mb), Some(ma)) = (mate_before, mate_after) {
        if mb > 0 {
            if ma == 0 {
                return Quality::Best;
            }
            if ma > 0 {
                let slower = ma - (mb - 1);
                return if slower <= 0 {
                    Quality::Best
                } else if slower <= 2 {
                    Quality::Excellent
                } else {
                    Quality::Good
                };
            }
        }
        if mb < 0 && ma < 0 {
            let faster = (-mb) - (-ma);
            return if faster <= 0 {
                Quality::Best
            } else if faster <= 2 {
                Quality::Excellent
            } else {
                Quality::Good
            };
        }
    }
    let cp_loss = before.mover_cp(color) - after.mover_cp(color);
    if cp_loss < 50 {
        Quality::Best
    } else if cp_loss < 150 {
        Quality::Excellent
    } else {
        Quality::Good
    }
}

#[derive(Debug, Clone)]
pub struct GradeFrom {
    pub ply: u32,
    pub prev: Option<Quality>,
    pub book: bool,
}

pub fn classify_moves<F>(
    positions: &[PositionEval],
    moves: &[(String, String)],
    is_book: F,
    from: Option<&GradeFrom>,
) -> Vec<MoveReview>
where
    F: Fn(&str, u32) -> bool,
{
    let mut out: Vec<MoveReview> = Vec::with_capacity(moves.len());
    let offset = from.map(|f| f.ply).unwrap_or(0);
    let mut book_run = from.map(|f| f.book).unwrap_or(true);

    for (i, (san, uci)) in moves.iter().enumerate() {
        let before = &positions[i];
        let after = &positions[i + 1];
        let pos = Position::from_fen(&before.fen).ok();
        let color = pos.as_ref().map(|p| p.turn).unwrap_or(Color::White);
        let pov = |w: f64| if color == Color::White { w } else { 100.0 - w };
        let win_before = pov(before.score.win_percent());
        let win_after = pov(after.score.win_percent());
        let loss = (win_before - win_after).max(0.0);
        let best = before
            .lines
            .first()
            .and_then(|l| l.pv.first())
            .map(String::as_str);
        let second = before.lines.get(1);
        let legal = pos.as_ref().map(|p| p.legal_moves().len()).unwrap_or(2);
        let ply = offset + i as u32 + 1;

        let quality = if book_run && is_book(&after.fen, ply) {
            Quality::Book
        } else {
            book_run = false;
            let mut q = if legal == 1 {
                Quality::Forced
            } else if best == Some(uci.as_str()) {
                Quality::Best
            } else if loss < 0.5 {
                saturated_quality(before.score, after.score, color)
            } else if loss < 2.0 {
                Quality::Excellent
            } else if loss < 5.0 {
                Quality::Good
            } else if loss < 10.0 {
                Quality::Inaccuracy
            } else if loss < 20.0 {
                Quality::Mistake
            } else {
                Quality::Blunder
            };

            let prev = if i > 0 {
                Some(out[i - 1].quality)
            } else {
                from.and_then(|f| f.prev)
            };
            let opp_erred = matches!(
                prev,
                Some(Quality::Mistake | Quality::Blunder | Quality::Miss)
            );
            if opp_erred
                && matches!(q, Quality::Inaccuracy | Quality::Mistake | Quality::Blunder)
                && loss >= 8.0
                && win_before >= 60.0
                && win_after >= 50.0
            {
                q = Quality::Miss;
            }

            let sign = match color {
                Color::White => 1,
                Color::Black => -1,
            };
            let mate_before = before.score.mate.map(|m| m * sign);
            let still_mates = after.score.mate.is_some() && after.score.mover_cp(color) > 0;
            if q != Quality::Forced
                && best != Some(uci.as_str())
                && mate_before.is_some_and(|m| m > 0 && m <= MISSED_MATE_MAX)
                && !still_mates
                && win_after >= 50.0
            {
                q = Quality::Miss;
            }

            if matches!(q, Quality::Best | Quality::Excellent) {
                let second_win = second.map(|s| pov(s.score.win_percent()));
                let is_sac = pos.as_ref().map(|p| p.is_sacrifice(uci)).unwrap_or(false);
                if win_after >= 50.0 && win_before < 97.0 && loss < 2.0 && is_sac {
                    q = Quality::Brilliant;
                } else if best == Some(uci.as_str())
                    && second_win.is_some_and(|sw| win_after - sw >= 15.0)
                    && win_before < 90.0
                    && legal > 1
                {
                    q = Quality::Great;
                }
            }
            q
        };

        let best_san = best.and_then(|b| {
            pos.as_ref()
                .and_then(|p| p.play_uci(b).ok().map(|(_, mv)| p.move_to_san(mv)))
        });

        out.push(MoveReview {
            ply,
            san: san.clone(),
            uci: uci.clone(),
            color,
            quality,
            loss,
            accuracy: move_accuracy(win_before, win_after),
            best_uci: best.map(String::from),
            best_san,
            score_after: after.score,
        });
    }
    out
}

pub fn retry_accepted(
    before: PositionEval,
    after: PositionEval,
    uci: &str,
    played_uci: &str,
) -> bool {
    if uci == played_uci {
        return false;
    }
    let res = classify_moves(
        &[before, after],
        &[(String::new(), uci.to_string())],
        |_, _| false,
        None,
    );
    res.first().is_some_and(|r| {
        matches!(
            r.quality,
            Quality::Brilliant | Quality::Great | Quality::Best | Quality::Excellent
        )
    })
}

pub fn count_qualities(reviews: &[MoveReview], color: Color) -> HashMap<Quality, u32> {
    let mut counts: HashMap<Quality, u32> = Quality::ALL.into_iter().map(|q| (q, 0)).collect();
    for r in reviews {
        if r.color == color {
            *counts.entry(r.quality).or_insert(0) += 1;
        }
    }
    counts
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::position::START_FEN;
    use crate::types::PvLine;

    #[test]
    fn blunder_and_best_classification_matches_ts() {
        let p0 = PositionEval {
            fen: START_FEN.to_string(),
            lines: vec![
                PvLine {
                    multipv: 1,
                    depth: 16,
                    score: Score::cp(30),
                    pv: vec!["e2e4".into()],
                    nodes: None,
                    nps: None,
                    wdl: None,
                },
                PvLine {
                    multipv: 2,
                    depth: 16,
                    score: Score::cp(20),
                    pv: vec!["d2d4".into()],
                    nodes: None,
                    nps: None,
                    wdl: None,
                },
            ],
            score: Score::cp(30),
        };
        let p1 = PositionEval {
            fen: "rnbqkbnr/pppppppp/8/8/8/5P2/PPPPP1PP/RNBQKBNR b KQkq - 0 1".into(),
            lines: vec![],
            score: Score::cp(-600),
        };
        let res = classify_moves(
            &[p0, p1],
            &[("f3".into(), "f2f3".into())],
            |_, _| false,
            None,
        );
        assert_eq!(res[0].quality, Quality::Blunder);
        assert!(res[0].loss > 20.0);
    }
}
