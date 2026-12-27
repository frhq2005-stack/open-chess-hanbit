import json

# Load existing catalog
with open('public/data/opening-catalog.json', 'r') as f:
    catalog = json.load(f)

# New packs to add
new_packs = [
    {
        "id": "royal-english",
        "name": "Royal English Opening",
        "family": "English Openings",
        "eco": "A20",
        "color": "w",
        "version": 1,
        "size": 0,  # Will be calculated on build
        "sha256": "",  # Will be calculated on build
        "file": "royal-english.json",
        "updated": "2026-12-17",
        "summary": {
            "en": "A solid flank opening controlling the d5 square and preparing a flexible setup.",
            "es": "Una apertura flank sólida que controla el cuadrado d5 y prepara una configuración flexible."
        },
        "stats": {
            "chapters": 1, "positions": 2, "branches": 0, "lines": 1, "moves": 2,
            "trainable": 1, "transpositions": 0, "opponentPositions": 0,
            "opponentLegal": 0, "opponentCovered": 0, "responseCoverage": 0,
            "practicalCoverage": 0, "traps": 0
        }
    },
    {
        "id": "sicilian-defense",
        "name": "Sicilian Defense",
        "family": "Sicilian Defense",
        "eco": "B50",
        "color": "b",
        "version": 1,
        "size": 0,
        "sha256": "",
        "file": "sicilian-defense.json",
        "updated": "2026-12-17",
        "summary": {
            "en": "Black's most popular response fighting for the center with ...d7 and ...a7 advances.",
            "es": "La respuesta más popular de las negras luchando por el centro con ...d7 y ...a7 avances."
        },
        "stats": {
            "chapters": 1, "positions": 2, "branches": 0, "lines": 1, "moves": 2,
            "trainable": 1, "transpositions": 0, "opponentPositions": 0,
            "opponentLegal": 0, "opponentCovered": 0, "responseCoverage": 0,
            "practicalCoverage": 0, "traps": 0
        }
    },
    {
        "id": "french-defense",
        "name": "French Defense",
        "family": "Semi-Open Games",
        "eco": "C00",
        "color": "b",
        "version": 1,
        "size": 0,
        "sha256": "",
        "file": "french-defense.json",
        "updated": "2026-12-17",
        "summary": {
            "en": "Black immediately stakes a claim to the d5 square, aiming for a solid pawn structure and counterplay.",
            "es": "Las negras reclaman inmediatamente el cuadrado d5, buscando una estructura de peones sólida y contraataque."
        },
        "stats": {
            "chapters": 1, "positions": 2, "branches": 0, "lines": 1, "moves": 2,
            "trainable": 1, "transpositions": 0, "opponentPositions": 0,
            "opponentLegal": 0, "opponentCovered": 0, "responseCoverage": 0,
            "practicalCoverage": 0, "traps": 0
        }
    }
]

catalog.extend(new_packs)

with open('public/data/opening-catalog.json', 'w') as f:
    json.dump(catalog, f, indent=2)

print(f"Added {len(new_packs)} new packs to catalog. Total: {len(catalog)}")