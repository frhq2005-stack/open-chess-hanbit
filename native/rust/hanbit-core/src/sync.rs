//! Local-first sync record compatible with `supabase/migrations/0001..0003`.
//! Uses Last-Write-Wins (LWW) with monotonic sequence tie-breaking.

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SyncRecord {
    pub id: String,
    pub kind: String,
    pub updated_at_ms: i64,
    pub seq: u64,
    pub deleted: bool,
    pub payload_json: String,
}

/// Exact LWW merge matching `0002_lww_and_seq.sql` & `0003_same_ts_noop.sql`.
pub fn merge_lww(local: &SyncRecord, remote: &SyncRecord) -> SyncRecord {
    if remote.updated_at_ms > local.updated_at_ms {
        remote.clone()
    } else if remote.updated_at_ms == local.updated_at_ms && remote.seq > local.seq {
        remote.clone()
    } else {
        local.clone()
    }
}
