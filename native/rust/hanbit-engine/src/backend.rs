//! Engine backend trait + production subprocess UCI driver.
//!
//! Android 10+ W^X note:
//! Executables live in `applicationInfo.nativeLibraryDir` packaged as `lib*.so`
//! (`libstockfish.so`, `libreckless.so`, `libfairy_stockfish.so`).
//! `SubprocessUciEngine` spawns them over stdin/stdout pipes with generation-
//! counted cancellation so switching positions never stalls or leaks zombies.

use std::fmt;
use std::io::{BufRead, BufReader, Write};
use std::path::PathBuf;
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{mpsc, Arc, Mutex};
use std::thread;

use hanbit_core::{Position, PvLine};

use crate::uci::{build_go_cmd, build_position_cmd, LineCollector};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum EngineKind {
    Stockfish,
    Reckless,
    FairyStockfish,
}

impl EngineKind {
    pub const fn id(self) -> &'static str {
        match self {
            EngineKind::Stockfish => "stockfish",
            EngineKind::Reckless => "reckless",
            EngineKind::FairyStockfish => "fairy_stockfish",
        }
    }

    pub const fn display_name(self) -> &'static str {
        match self {
            EngineKind::Stockfish => "Stockfish 19",
            EngineKind::Reckless => "Reckless",
            EngineKind::FairyStockfish => "Fairy-Stockfish",
        }
    }

    /// Standard Android W^X-compliant native library filename inside `jniLibs/arm64-v8a/`.
    pub const fn android_lib_name(self) -> &'static str {
        match self {
            EngineKind::Stockfish => "libstockfish.so",
            EngineKind::Reckless => "libreckless.so",
            EngineKind::FairyStockfish => "libfairy_stockfish.so",
        }
    }

    pub fn capabilities(self) -> EngineCapabilities {
        match self {
            EngineKind::Stockfish => EngineCapabilities {
                supports_multipv: true,
                supports_limit_strength: true,
                supports_skill_level: true,
                supports_chess960: true,
                supports_syzygy: true,
                supports_wdl: true,
                supports_variants: false,
                min_elo: 1320,
                max_elo: 3190,
            },
            EngineKind::Reckless => EngineCapabilities {
                supports_multipv: true,
                // Reckless focuses on maximum strength (no UCI_Elo limiter needed);
                // weak bot strengths route to Stockfish or temperature sampling.
                supports_limit_strength: false,
                supports_skill_level: false,
                supports_chess960: true,
                supports_syzygy: true,
                supports_wdl: true,
                supports_variants: false,
                min_elo: 3600,
                max_elo: 3900,
            },
            EngineKind::FairyStockfish => EngineCapabilities {
                supports_multipv: true,
                supports_limit_strength: true,
                supports_skill_level: true,
                supports_chess960: true,
                supports_syzygy: false,
                supports_wdl: false,
                supports_variants: true,
                min_elo: 500,
                max_elo: 2850,
            },
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct EngineCapabilities {
    pub supports_multipv: bool,
    pub supports_limit_strength: bool,
    pub supports_skill_level: bool,
    pub supports_chess960: bool,
    pub supports_syzygy: bool,
    pub supports_wdl: bool,
    pub supports_variants: bool,
    pub min_elo: u32,
    pub max_elo: u32,
}

#[derive(Debug, Clone)]
pub struct EngineConfig {
    pub kind: EngineKind,
    pub binary_path: PathBuf,
    pub threads: u32,
    pub hash_mb: u32,
    pub syzygy_path: Option<PathBuf>,
    pub eval_file: Option<PathBuf>,
    pub move_overhead_ms: u32,
}

impl EngineConfig {
    pub fn new(kind: EngineKind, binary_path: impl Into<PathBuf>) -> Self {
        Self {
            kind,
            binary_path: binary_path.into(),
            threads: 2,
            hash_mb: 64,
            syzygy_path: None,
            eval_file: None,
            move_overhead_ms: 15,
        }
    }
}

#[derive(Debug, Clone, Default)]
pub struct SearchOptions {
    pub depth: Option<u32>,
    pub movetime_ms: Option<u64>,
    pub nodes: Option<u64>,
    pub multipv: u32,
    pub elo: Option<u32>,
    pub skill: Option<u32>,
    pub variant: Option<String>,
    pub chess960: bool,
    pub history_start_fen: Option<String>,
    pub history_moves_uci: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SearchResult {
    pub bestmove: Option<String>,
    pub lines: Vec<PvLine>,
    pub depth: u32,
    pub stopped: bool,
}

#[derive(Debug)]
pub enum EngineError {
    SpawnFailed(String),
    Io(String),
    Protocol(String),
    Unsupported(String),
    Terminated,
}

impl fmt::Display for EngineError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            EngineError::SpawnFailed(s) => write!(f, "failed to spawn engine: {s}"),
            EngineError::Io(s) => write!(f, "engine I/O error: {s}"),
            EngineError::Protocol(s) => write!(f, "engine protocol error: {s}"),
            EngineError::Unsupported(s) => write!(f, "unsupported: {s}"),
            EngineError::Terminated => write!(f, "engine terminated"),
        }
    }
}

impl std::error::Error for EngineError {}

/// Uniform trait implemented by Stockfish, Reckless, Fairy-Stockfish, and mock test engines.
pub trait EngineBackend: Send {
    fn kind(&self) -> EngineKind;
    fn capabilities(&self) -> EngineCapabilities {
        self.kind().capabilities()
    }
    fn new_game(&mut self) -> Result<(), EngineError>;
    fn search(
        &mut self,
        fen: &str,
        opts: &SearchOptions,
        on_info: &mut dyn FnMut(&[PvLine], u32),
    ) -> Result<SearchResult, EngineError>;
    fn stop(&mut self);
    fn shutdown(&mut self);
}

struct RunningProcess {
    child: Child,
    stdin: ChildStdin,
    stdout_rx: mpsc::Receiver<String>,
    engine_name: String,
    current_multipv: u32,
    current_variant: Option<String>,
    current_chess960: bool,
}

/// Real subprocess UCI engine driver supporting Stockfish, Reckless, and Fairy-Stockfish.
pub struct SubprocessUciEngine {
    config: EngineConfig,
    proc: Option<RunningProcess>,
    gen: Arc<AtomicU64>,
    active_stdin: Arc<Mutex<Option<u64>>>,
}

impl SubprocessUciEngine {
    pub fn new(config: EngineConfig) -> Self {
        Self {
            config,
            proc: None,
            gen: Arc::new(AtomicU64::new(0)),
            active_stdin: Arc::new(Mutex::new(None)),
        }
    }

    pub fn engine_name(&self) -> &str {
        self.proc
            .as_ref()
            .map(|p| p.engine_name.as_str())
            .unwrap_or_else(|| self.config.kind.display_name())
    }

    fn ensure_started(&mut self) -> Result<&mut RunningProcess, EngineError> {
        if self.proc.is_some() {
            return Ok(self.proc.as_mut().unwrap());
        }
        let mut child = Command::new(&self.config.binary_path)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|e| EngineError::SpawnFailed(format!("{}: {e}", self.config.binary_path.display())))?;

        let stdin = child.stdin.take().ok_or_else(|| EngineError::Io("missing stdin".into()))?;
        let stdout = child.stdout.take().ok_or_else(|| EngineError::Io("missing stdout".into()))?;

        let (tx, rx) = mpsc::channel::<String>();
        thread::spawn(move || {
            let reader = BufReader::new(stdout);
            for line in reader.lines() {
                match line {
                    Ok(l) => {
                        if tx.send(l).is_err() {
                            break;
                        }
                    }
                    Err(_) => break,
                }
            }
        });

        let mut rp = RunningProcess {
            child,
            stdin,
            stdout_rx: rx,
            engine_name: self.config.kind.display_name().to_string(),
            current_multipv: 1,
            current_variant: None,
            current_chess960: false,
        };

        Self::send_raw(&mut rp, "uci")?;
        while let Ok(line) = rp.stdout_rx.recv() {
            if let Some(name) = line.strip_prefix("id name ") {
                rp.engine_name = name.trim().to_string();
            }
            if line.trim() == "uciok" {
                break;
            }
        }

        let caps = self.config.kind.capabilities();
        Self::send_raw(&mut rp, &format!("setoption name Threads value {}", self.config.threads.max(1)))?;
        Self::send_raw(&mut rp, &format!("setoption name Hash value {}", self.config.hash_mb.max(8)))?;
        Self::send_raw(
            &mut rp,
            &format!("setoption name Move Overhead value {}", self.config.move_overhead_ms),
        )?;
        if caps.supports_wdl {
            let _ = Self::send_raw(&mut rp, "setoption name UCI_ShowWDL value true");
        }
        if let Some(ref eval) = self.config.eval_file {
            if matches!(self.config.kind, EngineKind::Stockfish) {
                let _ = Self::send_raw(&mut rp, &format!("setoption name EvalFile value {}", eval.display()));
            }
        }
        if caps.supports_syzygy {
            if let Some(ref syz) = self.config.syzygy_path {
                let _ = Self::send_raw(&mut rp, &format!("setoption name SyzygyPath value {}", syz.display()));
            }
        }
        Self::wait_ready(&mut rp)?;
        self.proc = Some(rp);
        Ok(self.proc.as_mut().unwrap())
    }

    fn send_raw(rp: &mut RunningProcess, cmd: &str) -> Result<(), EngineError> {
        writeln!(rp.stdin, "{cmd}").map_err(|e| EngineError::Io(e.to_string()))?;
        rp.stdin.flush().map_err(|e| EngineError::Io(e.to_string()))
    }

    fn wait_ready(rp: &mut RunningProcess) -> Result<(), EngineError> {
        Self::send_raw(rp, "isready")?;
        while let Ok(line) = rp.stdout_rx.recv() {
            if line.trim() == "readyok" {
                return Ok(());
            }
        }
        Err(EngineError::Terminated)
    }
}

impl EngineBackend for SubprocessUciEngine {
    fn kind(&self) -> EngineKind {
        self.config.kind
    }

    fn new_game(&mut self) -> Result<(), EngineError> {
        self.stop();
        let rp = self.ensure_started()?;
        Self::send_raw(rp, "ucinewgame")?;
        Self::wait_ready(rp)
    }

    fn search(
        &mut self,
        fen: &str,
        opts: &SearchOptions,
        on_info: &mut dyn FnMut(&[PvLine], u32),
    ) -> Result<SearchResult, EngineError> {
        let my_gen = self.gen.fetch_add(1, Ordering::SeqCst) + 1;
        *self.active_stdin.lock().unwrap() = Some(my_gen);

        let caps = self.config.kind.capabilities();
        let kind = self.config.kind;
        let gen_flag = Arc::clone(&self.gen);
        let rp = self.ensure_started()?;

        // Drain stale lines from prior stopped searches.
        while rp.stdout_rx.try_recv().is_ok() {}

        let legal_cap = Position::from_fen(fen)
            .map(|p| p.legal_moves().len().max(1) as u32)
            .unwrap_or(20);
        let multipv = opts.multipv.max(1).min(legal_cap);
        if rp.current_multipv != multipv {
            Self::send_raw(rp, &format!("setoption name MultiPV value {multipv}"))?;
            rp.current_multipv = multipv;
        }

        if caps.supports_variants && opts.variant != rp.current_variant {
            let v = opts.variant.as_deref().unwrap_or("chess");
            Self::send_raw(rp, &format!("setoption name UCI_Variant value {v}"))?;
            Self::send_raw(rp, "ucinewgame")?;
            rp.current_variant = opts.variant.clone();
        }

        if caps.supports_chess960 && opts.chess960 != rp.current_chess960 {
            Self::send_raw(
                rp,
                &format!("setoption name UCI_Chess960 value {}", opts.chess960),
            )?;
            rp.current_chess960 = opts.chess960;
        }

        if caps.supports_limit_strength {
            if let Some(elo) = opts.elo {
                let clamped = elo.clamp(caps.min_elo, caps.max_elo);
                Self::send_raw(rp, "setoption name UCI_LimitStrength value true")?;
                Self::send_raw(rp, &format!("setoption name UCI_Elo value {clamped}"))?;
            } else {
                Self::send_raw(rp, "setoption name UCI_LimitStrength value false")?;
            }
        }

        if caps.supports_skill_level {
            let skill = opts.skill.unwrap_or(20).min(20);
            Self::send_raw(rp, &format!("setoption name Skill Level value {skill}"))?;
        }

        let _ = kind; // reserved for engine-specific tuning hooks
        Self::wait_ready(rp)?;

        let white_to_move = fen.split_whitespace().nth(1).unwrap_or("w") == "w";
        let history = opts
            .history_start_fen
            .as_deref()
            .map(|sf| (sf, opts.history_moves_uci.as_slice()));
        let pos_cmd = build_position_cmd(fen, history);
        Self::send_raw(rp, &pos_cmd)?;
        Self::send_raw(rp, &build_go_cmd(opts.depth, opts.movetime_ms, opts.nodes))?;

        let mut collector = LineCollector::new(white_to_move, multipv);
        let mut stopped = false;

        while let Ok(line) = rp.stdout_rx.recv() {
            if gen_flag.load(Ordering::SeqCst) != my_gen && !stopped {
                stopped = true;
                let _ = Self::send_raw(rp, "stop");
            }
            if let Some(bestmove) = collector.take(&line, |lines, depth| on_info(lines, depth)) {
                return Ok(collector.into_result(bestmove, stopped));
            }
        }

        // Process died mid-search: clear handle so next call restarts cleanly.
        self.proc = None;
        Err(EngineError::Terminated)
    }

    fn stop(&mut self) {
        self.gen.fetch_add(1, Ordering::SeqCst);
        if let Some(ref mut rp) = self.proc {
            let _ = Self::send_raw(rp, "stop");
        }
    }

    fn shutdown(&mut self) {
        self.stop();
        if let Some(mut rp) = self.proc.take() {
            let _ = Self::send_raw(&mut rp, "quit");
            let _ = rp.child.wait();
        }
    }
}

impl Drop for SubprocessUciEngine {
    fn drop(&mut self) {
        self.shutdown();
    }
}
