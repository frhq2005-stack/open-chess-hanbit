//! Hanbit FFI — zero-dependency, panic-safe C-ABI + Android JNI bridge.
//!
//! Exports clean functions for `app.hanbit.chess.core.HanbitNative`:
//! - `legalMovesJson(fen)` -> JSON array of legal UCI+SAN moves & position flags
//! - `playUciJson(fen, uci)` -> resulting FEN, SAN, check/mate/stalemate/draw status
//! - `parsePgnJson(pgn)` -> full tags, FENs, SANs, UCIs, result
//! - `classifyMoveJson(fenBefore, fenAfter, uci, bestUci, cpBefore, cpAfter, mateBefore, mateAfter, secondCp)`
//! - `routeEnginesJson(fen, variant, eloLimit, hasSf, hasRk, hasFairy, mode)`
//! - `dualConsensusJson(sfBest, sfCp, sfDepth, rkBest, rkCp, rkDepth)`
//! - `estimateRating(accuracy)` / `hardwareBudgetJson(cores, ramMb, batterySaver, throttled)`
//!
//! All functions catch panics so the Android JVM process never aborts on malformed input.

use std::ffi::{CStr, CString};
use std::os::raw::{c_char, c_int, c_void};
use std::panic::catch_unwind;

use hanbit_core::{
    classify_moves, position::standard_engine_takes, rating, review, Color, Position, PositionEval,
    PvLine, Score,
};
use hanbit_engine::{DualAnalysisResult, EngineMode, EngineRouter, HardwareBudget, SearchResult};

pub fn json_escape(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for ch in s.chars() {
        match ch {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if (c as u32) < 0x20 => out.push_str(&format!("\\u{:04x}", c as u32)),
            c => out.push(c),
        }
    }
    out
}

pub fn legal_moves_json(fen: &str) -> String {
    let Ok(pos) = Position::from_fen(fen) else {
        return r#"{"ok":false,"error":"invalid FEN"}"#.into();
    };
    let moves = pos.legal_moves();
    let mut items = Vec::with_capacity(moves.len());
    for mv in moves {
        let san = pos.move_to_san(mv);
        let promo = mv
            .promotion
            .map(|p| format!("\"{}\"", p.lower_char()))
            .unwrap_or_else(|| "null".into());
        items.push(format!(
            r#"{{"uci":"{}","san":"{}","from":"{}","to":"{}","promotion":{promo},"ep":{},"castling":{}}}"#,
            mv.to_uci(),
            json_escape(&san),
            mv.from,
            mv.to,
            mv.is_en_passant,
            mv.is_castling
        ));
    }
    format!(
        r#"{{"ok":true,"fen":"{}","turn":"{}","inCheck":{},"checkmate":{},"stalemate":{},"insufficient":{},"standardEngineTakes":{},"material":{},"moves":[{}]}}"#,
        json_escape(&pos.to_fen()),
        pos.turn.as_char(),
        pos.is_in_check(pos.turn),
        pos.is_checkmate(),
        pos.is_stalemate(),
        pos.is_insufficient_material(),
        standard_engine_takes(fen),
        pos.material_balance(),
        items.join(",")
    )
}

pub fn play_uci_json(fen: &str, uci: &str) -> String {
    let Ok(pos) = Position::from_fen(fen) else {
        return r#"{"ok":false,"error":"invalid FEN"}"#.into();
    };
    match pos.play_uci(uci) {
        Ok((next, mv)) => {
            let san = pos.move_to_san(mv);
            let term = review::terminal_score(&next.to_fen());
            format!(
                r#"{{"ok":true,"fen":"{}","uci":"{}","san":"{}","turn":"{}","inCheck":{},"checkmate":{},"stalemate":{},"insufficient":{},"terminal":{}}}"#,
                json_escape(&next.to_fen()),
                mv.to_uci(),
                json_escape(&san),
                next.turn.as_char(),
                next.is_in_check(next.turn),
                next.is_checkmate(),
                next.is_stalemate(),
                next.is_insufficient_material(),
                term.is_some()
            )
        }
        Err(e) => format!(r#"{{"ok":false,"error":"{}"}}"#, json_escape(&e.to_string())),
    }
}

pub fn parse_pgn_json(pgn: &str) -> String {
    match hanbit_core::pgn::ParsedGame::parse_pgn(pgn) {
        Ok(g) => {
            let fens: Vec<String> = g.fens.iter().map(|s| format!("\"{}\"", json_escape(s))).collect();
            let sans: Vec<String> = g.moves_san.iter().map(|s| format!("\"{}\"", json_escape(s))).collect();
            let ucis: Vec<String> = g.moves_uci.iter().map(|s| format!("\"{}\"", json_escape(s))).collect();
            let tags: Vec<String> = g
                .tags
                .iter()
                .map(|(k, v)| format!("\"{}\":\"{}\"", json_escape(k), json_escape(v)))
                .collect();
            format!(
                r#"{{"ok":true,"startFen":"{}","result":"{}","tags":{{{}}},"fens":[{}],"sans":[{}],"ucis":[{}]}}"#,
                json_escape(&g.start_fen),
                json_escape(&g.result),
                tags.join(","),
                fens.join(","),
                sans.join(","),
                ucis.join(",")
            )
        }
        Err(e) => format!(r#"{{"ok":false,"error":"{}"}}"#, json_escape(&e.to_string())),
    }
}

#[allow(clippy::too_many_arguments)]
pub fn route_engines_json(
    fen: &str,
    variant: &str,
    elo_limit: i32,
    has_sf: bool,
    has_rk: bool,
    has_fairy: bool,
    mode_str: &str,
) -> String {
    let mode = match mode_str {
        "stockfish" => EngineMode::Stockfish,
        "reckless" => EngineMode::Reckless,
        "dual" | "dual_consensus" => EngineMode::DualConsensus,
        "fairy" | "fairy_stockfish" => EngineMode::FairyStockfish,
        _ => EngineMode::Auto,
    };
    let router = EngineRouter::new(mode, has_sf, has_rk, has_fairy);
    let var_opt = if variant.is_empty() { None } else { Some(variant) };
    let elo_opt = if elo_limit > 0 { Some(elo_limit as u32) } else { None };
    let engines: Vec<String> = router
        .route(fen, var_opt, elo_opt)
        .into_iter()
        .map(|k| format!("\"{}\"", k.id()))
        .collect();
    format!(r#"{{"engines":[{}]}}"#, engines.join(","))
}

pub fn dual_consensus_json(
    sf_best: &str,
    sf_cp: i32,
    sf_depth: u32,
    rk_best: &str,
    rk_cp: i32,
    rk_depth: u32,
) -> String {
    let make = |best: &str, cp: i32, depth: u32| SearchResult {
        bestmove: if best.is_empty() { None } else { Some(best.to_string()) },
        lines: if best.is_empty() {
            vec![]
        } else {
            vec![PvLine {
                multipv: 1,
                depth,
                score: Score::cp(cp),
                pv: vec![best.to_string()],
                nodes: None,
                nps: None,
                wdl: None,
            }]
        },
        depth,
        stopped: false,
    };
    let res = DualAnalysisResult::combine(
        make(sf_best, sf_cp, sf_depth),
        make(rk_best, rk_cp, rk_depth),
    );
    let consensus_cp = res.consensus_score.cp.unwrap_or(0);
    format!(
        r#"{{"consensusCp":{consensus_cp},"consensusText":"{}","movesAgree":{},"winDelta":{:.2},"criticalDisagreement":{}}}"#,
        json_escape(&res.consensus_score.format_display()),
        res.moves_agree,
        res.win_delta,
        res.is_critical_disagreement
    )
}

pub fn hardware_budget_json(cores: u32, ram_mb: u32, battery_saver: bool, throttled: bool) -> String {
    let b = HardwareBudget::for_mobile(cores, ram_mb, battery_saver, throttled);
    let ((t1, h1), (t2, h2)) = b.dual_split();
    format!(
        r#"{{"totalThreads":{},"totalHashMb":{},"lowMemory":{},"dualStockfish":{{"threads":{t1},"hashMb":{h1}}},"dualReckless":{{"threads":{t2},"hashMb":{h2}}}}}"#,
        b.total_threads, b.total_hash_mb, b.is_low_memory
    )
}

#[allow(clippy::too_many_arguments)]
pub fn classify_move_json(
    fen_before: &str,
    fen_after: &str,
    uci: &str,
    best_uci: &str,
    cp_before: i32,
    cp_after: i32,
    second_cp: i32,
    has_second: bool,
) -> String {
    let mut lines = vec![];
    if !best_uci.is_empty() {
        lines.push(PvLine {
            multipv: 1,
            depth: 16,
            score: Score::cp(cp_before),
            pv: vec![best_uci.to_string()],
            nodes: None,
            nps: None,
            wdl: None,
        });
    }
    if has_second {
        lines.push(PvLine {
            multipv: 2,
            depth: 16,
            score: Score::cp(second_cp),
            pv: vec![],
            nodes: None,
            nps: None,
            wdl: None,
        });
    }
    let before = PositionEval {
        fen: fen_before.to_string(),
        lines,
        score: Score::cp(cp_before),
    };
    let after = PositionEval {
        fen: fen_after.to_string(),
        lines: vec![],
        score: Score::cp(cp_after),
    };
    let reviews = classify_moves(
        &[before, after],
        &[(String::new(), uci.to_string())],
        |_, _| false,
        None,
    );
    let Some(r) = reviews.first() else {
        return r#"{"ok":false}"#.into();
    };
    let sym = r.quality.symbol().unwrap_or("");
    let best_san = r.best_san.as_deref().unwrap_or("");
    format!(
        r#"{{"ok":true,"quality":"{}","symbol":"{}","loss":{:.2},"accuracy":{:.2},"bestSan":"{}","ratingEstimate":{}}}"#,
        r.quality.as_str(),
        json_escape(sym),
        r.loss,
        r.accuracy,
        json_escape(best_san),
        rating::estimate_rating(r.accuracy)
    )
}

pub fn update_elo_value(rating_val: f64, opp: f64, score: f64, games_played: u32) -> f64 {
    rating::update_elo(rating_val, opp, score, games_played)
}

pub fn win_percent_value(cp: i32) -> f64 {
    Score::cp(cp).win_percent()
}

pub fn color_from_turn(turn: &str) -> Color {
    if turn == "b" { Color::Black } else { Color::White }
}

// ---------------------------------------------------------------------------
// C-ABI exports (usable from C, Swift, Flutter FFI, Python ctypes, etc.)
// ---------------------------------------------------------------------------

fn c_str_to_string(ptr: *const c_char) -> String {
    if ptr.is_null() {
        return String::new();
    }
    unsafe { CStr::from_ptr(ptr).to_string_lossy().into_owned() }
}

fn string_to_c_ptr(s: String) -> *mut c_char {
    CString::new(s).unwrap_or_else(|_| CString::new("{}").unwrap()).into_raw()
}

/// Free a string allocated by any `hanbit_*` C-ABI function.
#[no_mangle]
pub unsafe extern "C" fn hanbit_free_string(ptr: *mut c_char) {
    if !ptr.is_null() {
        drop(CString::from_raw(ptr));
    }
}

#[no_mangle]
pub extern "C" fn hanbit_legal_moves_json(fen: *const c_char) -> *mut c_char {
    let res = catch_unwind(|| legal_moves_json(&c_str_to_string(fen)))
        .unwrap_or_else(|_| r#"{"ok":false,"error":"panic"}"#.into());
    string_to_c_ptr(res)
}

#[no_mangle]
pub extern "C" fn hanbit_play_uci_json(fen: *const c_char, uci: *const c_char) -> *mut c_char {
    let res = catch_unwind(|| play_uci_json(&c_str_to_string(fen), &c_str_to_string(uci)))
        .unwrap_or_else(|_| r#"{"ok":false,"error":"panic"}"#.into());
    string_to_c_ptr(res)
}

#[no_mangle]
pub extern "C" fn hanbit_parse_pgn_json(pgn: *const c_char) -> *mut c_char {
    let res = catch_unwind(|| parse_pgn_json(&c_str_to_string(pgn)))
        .unwrap_or_else(|_| r#"{"ok":false,"error":"panic"}"#.into());
    string_to_c_ptr(res)
}

// ---------------------------------------------------------------------------
// Zero-dependency Android JNI shim for `app.hanbit.chess.core.HanbitNative`
// ---------------------------------------------------------------------------
#[repr(C)]
pub struct JNINativeInterface {
    _reserved0: *mut c_void,
    _reserved1: *mut c_void,
    _reserved2: *mut c_void,
    _reserved3: *mut c_void,
    _pad: [*mut c_void; 163],
    // Index 167: NewStringUTF
    new_string_utf: unsafe extern "C" fn(env: *mut JNIEnv, utf: *const c_char) -> *mut c_void,
    _pad2: *mut c_void,
    // Index 169: GetStringUTFChars
    get_string_utf_chars:
        unsafe extern "C" fn(env: *mut JNIEnv, str_obj: *mut c_void, is_copy: *mut u8) -> *const c_char,
    // Index 170: ReleaseStringUTFChars
    release_string_utf_chars:
        unsafe extern "C" fn(env: *mut JNIEnv, str_obj: *mut c_void, chars: *const c_char),
}

pub type JNIEnv = *const JNINativeInterface;

unsafe fn jstring_to_rust(env: *mut JNIEnv, jstr: *mut c_void) -> String {
    if env.is_null() || jstr.is_null() {
        return String::new();
    }
    let funcs = &**env;
    let ptr = (funcs.get_string_utf_chars)(env, jstr, std::ptr::null_mut());
    if ptr.is_null() {
        return String::new();
    }
    let out = CStr::from_ptr(ptr).to_string_lossy().into_owned();
    (funcs.release_string_utf_chars)(env, jstr, ptr);
    out
}

unsafe fn rust_to_jstring(env: *mut JNIEnv, s: String) -> *mut c_void {
    if env.is_null() {
        return std::ptr::null_mut();
    }
    let c = CString::new(s).unwrap_or_else(|_| CString::new("{}").unwrap());
    ((**env).new_string_utf)(env, c.as_ptr())
}

#[no_mangle]
pub unsafe extern "C" fn Java_app_hanbit_chess_core_HanbitNative_legalMovesJson(
    env: *mut JNIEnv,
    _clazz: *mut c_void,
    fen: *mut c_void,
) -> *mut c_void {
    let f = jstring_to_rust(env, fen);
    let out = catch_unwind(|| legal_moves_json(&f))
        .unwrap_or_else(|_| r#"{"ok":false,"error":"panic"}"#.into());
    rust_to_jstring(env, out)
}

#[no_mangle]
pub unsafe extern "C" fn Java_app_hanbit_chess_core_HanbitNative_playUciJson(
    env: *mut JNIEnv,
    _clazz: *mut c_void,
    fen: *mut c_void,
    uci: *mut c_void,
) -> *mut c_void {
    let f = jstring_to_rust(env, fen);
    let u = jstring_to_rust(env, uci);
    let out = catch_unwind(|| play_uci_json(&f, &u))
        .unwrap_or_else(|_| r#"{"ok":false,"error":"panic"}"#.into());
    rust_to_jstring(env, out)
}

#[no_mangle]
pub unsafe extern "C" fn Java_app_hanbit_chess_core_HanbitNative_parsePgnJson(
    env: *mut JNIEnv,
    _clazz: *mut c_void,
    pgn: *mut c_void,
) -> *mut c_void {
    let p = jstring_to_rust(env, pgn);
    let out = catch_unwind(|| parse_pgn_json(&p))
        .unwrap_or_else(|_| r#"{"ok":false,"error":"panic"}"#.into());
    rust_to_jstring(env, out)
}

#[no_mangle]
pub unsafe extern "C" fn Java_app_hanbit_chess_core_HanbitNative_routeEnginesJson(
    env: *mut JNIEnv,
    _clazz: *mut c_void,
    fen: *mut c_void,
    variant: *mut c_void,
    elo_limit: c_int,
    has_sf: u8,
    has_rk: u8,
    has_fairy: u8,
    mode: *mut c_void,
) -> *mut c_void {
    let f = jstring_to_rust(env, fen);
    let v = jstring_to_rust(env, variant);
    let m = jstring_to_rust(env, mode);
    let out = catch_unwind(|| {
        route_engines_json(&f, &v, elo_limit, has_sf != 0, has_rk != 0, has_fairy != 0, &m)
    })
    .unwrap_or_else(|_| r#"{"engines":[]}"#.into());
    rust_to_jstring(env, out)
}

#[no_mangle]
pub unsafe extern "C" fn Java_app_hanbit_chess_core_HanbitNative_dualConsensusJson(
    env: *mut JNIEnv,
    _clazz: *mut c_void,
    sf_best: *mut c_void,
    sf_cp: c_int,
    sf_depth: c_int,
    rk_best: *mut c_void,
    rk_cp: c_int,
    rk_depth: c_int,
) -> *mut c_void {
    let sb = jstring_to_rust(env, sf_best);
    let rb = jstring_to_rust(env, rk_best);
    let out = catch_unwind(|| {
        dual_consensus_json(
            &sb,
            sf_cp,
            sf_depth.max(0) as u32,
            &rb,
            rk_cp,
            rk_depth.max(0) as u32,
        )
    })
    .unwrap_or_else(|_| r#"{"consensusCp":0,"movesAgree":false}"#.into());
    rust_to_jstring(env, out)
}

#[no_mangle]
pub unsafe extern "C" fn Java_app_hanbit_chess_core_HanbitNative_hardwareBudgetJson(
    env: *mut JNIEnv,
    _clazz: *mut c_void,
    cores: c_int,
    ram_mb: c_int,
    battery_saver: u8,
    throttled: u8,
) -> *mut c_void {
    let out = catch_unwind(|| {
        hardware_budget_json(
            cores.max(1) as u32,
            ram_mb.max(512) as u32,
            battery_saver != 0,
            throttled != 0,
        )
    })
    .unwrap_or_else(|_| r#"{"totalThreads":1,"totalHashMb":32}"#.into());
    rust_to_jstring(env, out)
}

#[no_mangle]
pub unsafe extern "C" fn Java_app_hanbit_chess_core_HanbitNative_classifyMoveJson(
    env: *mut JNIEnv,
    _clazz: *mut c_void,
    fen_before: *mut c_void,
    fen_after: *mut c_void,
    uci: *mut c_void,
    best_uci: *mut c_void,
    cp_before: c_int,
    cp_after: c_int,
    second_cp: c_int,
    has_second: u8,
) -> *mut c_void {
    let fb = jstring_to_rust(env, fen_before);
    let fa = jstring_to_rust(env, fen_after);
    let u = jstring_to_rust(env, uci);
    let b = jstring_to_rust(env, best_uci);
    let out = catch_unwind(|| {
        classify_move_json(&fb, &fa, &u, &b, cp_before, cp_after, second_cp, has_second != 0)
    })
    .unwrap_or_else(|_| r#"{"ok":false}"#.into());
    rust_to_jstring(env, out)
}

#[cfg(test)]
mod tests {
    use super::*;
    use hanbit_core::position::START_FEN;

    #[test]
    fn ffi_json_helpers_produce_valid_payloads() {
        let lm = legal_moves_json(START_FEN);
        assert!(lm.contains(r#""ok":true"#));
        assert!(lm.contains(r#""uci":"e2e4""#));

        let played = play_uci_json(START_FEN, "e2e4");
        assert!(played.contains(r#""san":"e4""#));

        let dual = dual_consensus_json("e2e4", 35, 20, "d2d4", -180, 20);
        assert!(dual.contains(r#""movesAgree":false"#));
        assert!(dual.contains(r#""criticalDisagreement":true"#));

        let budget = hardware_budget_json(8, 8192, false, false);
        assert!(budget.contains(r#""totalThreads":4"#));
    }
}
