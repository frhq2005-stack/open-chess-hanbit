//! Compact puzzle model & Sprint session logic.

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Puzzle {
    pub id: String,
    pub fen: String,
    pub moves_uci: Vec<String>,
    pub rating: u32,
    pub themes: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PuzzleSprintState {
    pub solved: u32,
    pub strikes: u32,
    pub max_strikes: u32,
    pub best_streak: u32,
    pub current_streak: u32,
}

impl Default for PuzzleSprintState {
    fn default() -> Self {
        Self {
            solved: 0,
            strikes: 0,
            max_strikes: 3,
            best_streak: 0,
            current_streak: 0,
        }
    }
}

impl PuzzleSprintState {
    pub fn record_solve(&mut self) {
        self.solved += 1;
        self.current_streak += 1;
        self.best_streak = self.best_streak.max(self.current_streak);
    }

    pub fn record_miss(&mut self) {
        self.strikes += 1;
        self.current_streak = 0;
    }

    pub fn is_over(&self) -> bool {
        self.strikes >= self.max_strikes
    }
}
