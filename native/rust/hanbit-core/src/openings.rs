//! Fast EPD-keyed opening lookup table for instant offline book checks.

use std::collections::HashMap;

use crate::position::epd_of_fen;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct OpeningEntry {
    pub eco: String,
    pub name: String,
}

#[derive(Debug, Default)]
pub struct OpeningBook {
    by_epd: HashMap<String, OpeningEntry>,
}

impl OpeningBook {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn insert(&mut self, fen: &str, eco: impl Into<String>, name: impl Into<String>) {
        self.by_epd.insert(
            epd_of_fen(fen),
            OpeningEntry {
                eco: eco.into(),
                name: name.into(),
            },
        );
    }

    pub fn lookup(&self, fen: &str) -> Option<&OpeningEntry> {
        self.by_epd.get(&epd_of_fen(fen))
    }

    pub fn contains(&self, fen: &str) -> bool {
        self.lookup(fen).is_some()
    }

    pub fn len(&self) -> usize {
        self.by_epd.len()
    }

    pub fn is_empty(&self) -> bool {
        self.by_epd.is_empty()
    }
}
