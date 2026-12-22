//! Hybrid NNUE asset management metadata & offline state tracking.
//! Keeps the base APK slim by downloading large NNUE neural nets once
//! (verified by SHA-256) and running 100% offline forever afterwards.

use std::path::Path;

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum EngineAssetState {
    NotInstalled,
    Downloading { progress_pct: u8 },
    Ready { local_path: String, size_bytes: u64 },
    VerificationFailed { reason: String },
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct NnueAsset {
    pub id: String,
    pub engine_id: String,
    pub filename: String,
    pub download_url: String,
    pub sha256_hex: String,
    pub size_bytes: u64,
    pub is_default: bool,
}

impl NnueAsset {
    /// Quick offline presence & non-empty check before launching full SHA-256 verification.
    pub fn check_local_state(&self, dir: &Path) -> EngineAssetState {
        let path = dir.join(&self.filename);
        match std::fs::metadata(&path) {
            Ok(meta) if meta.is_file() && meta.len() > 0 => {
                if self.size_bytes > 0 && meta.len() != self.size_bytes {
                    EngineAssetState::VerificationFailed {
                        reason: format!("expected {} bytes, found {}", self.size_bytes, meta.len()),
                    }
                } else {
                    EngineAssetState::Ready {
                        local_path: path.to_string_lossy().to_string(),
                        size_bytes: meta.len(),
                    }
                }
            }
            _ => EngineAssetState::NotInstalled,
        }
    }
}
