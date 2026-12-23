//! Performance rating estimation & Elo/Glicko league math.

pub fn estimate_rating(accuracy: f64) -> u32 {
    const TABLE: [(f64, f64); 12] = [
        (0.0, 100.0),
        (40.0, 250.0),
        (50.0, 400.0),
        (60.0, 750.0),
        (70.0, 1150.0),
        (78.0, 1500.0),
        (84.0, 1850.0),
        (88.0, 2100.0),
        (92.0, 2400.0),
        (95.0, 2700.0),
        (98.0, 3000.0),
        (100.0, 3200.0),
    ];
    for w in TABLE.windows(2) {
        let (a0, r0) = w[0];
        let (a1, r1) = w[1];
        if accuracy <= a1 {
            let v = r0 + ((accuracy - a0) / (a1 - a0)) * (r1 - r0);
            return ((v / 50.0).round() * 50.0) as u32;
        }
    }
    3200
}

pub fn expected_score(rating_a: f64, rating_b: f64) -> f64 {
    1.0 / (1.0 + 10f64.powf((rating_b - rating_a) / 400.0))
}

/// Update Elo with provisional K-factor support for new players & league climb.
pub fn update_elo(rating: f64, opponent: f64, score: f64, games_played: u32) -> f64 {
    let k = if games_played < 20 {
        40.0
    } else if rating >= 2400.0 {
        16.0
    } else {
        24.0
    };
    (rating + k * (score - expected_score(rating, opponent))).max(100.0)
}
