/**
 * The endgame lessons of the 0.15.1 app: 26 techniques, each with a short guided lesson
 * and three practice levels. Texts are the original English and Spanish; other languages
 * come from the content overlays like the lessons'.
 */

/** A line of text in the two bundled languages. */
export interface EndgameText {
  en: string
  es: string
}

export type EndgameGoal = 'mate' | 'win' | 'draw' | 'promote' | 'pawn'

/** One board position: either find the expected move, or play it out against the engine. */
export type EndgameStep =
  | { kind: 'puzzle'; fen: string; text: EndgameText; moves: string[]; also?: string[] }
  | { kind: 'practice'; fen: string; text: EndgameText; goal: EndgameGoal; hold?: number }

export interface EndgameLevel {
  id: string
  n: number
  name: EndgameText
  steps: EndgameStep[]
}

export interface EndgameLesson {
  id: string
  goal: EndgameGoal
  side: 'w' | 'b'
  title: EndgameText
  intro: EndgameText
  lesson: EndgameStep[]
  levels: EndgameLevel[]
}

export const ENDGAMES: EndgameLesson[] = [
  {
    "id": "queen-checkmate",
    "goal": "mate",
    "side": "w",
    "title": {
      "en": "Queen checkmate",
      "es": "Jaque mate con dama"
    },
    "intro": {
      "en": "Use the queen to take away a rank or file at a time without letting the king capture it. Once the lone king is on the edge, bring your king close enough to protect the queen, then deliver the supported mate.",
      "es": "Usa la dama para quitarle una fila o columna cada vez sin dejar que el rey la capture. Cuando el rey rival llegue al borde, acerca el tuyo para proteger la dama y da mate con apoyo."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "8/8/8/2k5/8/8/8/3QK3 w - - 0 1",
        "text": {
          "en": "Move the queen to d3. It controls the squares around the king without standing where the king can take it.",
          "es": "Lleva la dama a d3. Controla las casillas alrededor del rey sin ponerla donde pueda capturarla."
        },
        "moves": [
          "d1d3",
          "c5c6",
          "d3d4",
          "c6c7",
          "d4d5",
          "c7c8",
          "d5d6",
          "c8b7"
        ]
      },
      {
        "kind": "puzzle",
        "fen": "8/1k6/3Q4/8/8/8/8/4K3 w - - 8 5",
        "text": {
          "en": "The queen has boxed the king on the edge. Bring your king closer; do not move the queen next to the enemy king unless your king protects it.",
          "es": "La dama ha encerrado al rey en el borde. Acerca tu rey; no pongas la dama junto al rey rival si el tuyo no la protege."
        },
        "moves": [
          "e1e2"
        ]
      },
      {
        "kind": "puzzle",
        "fen": "k7/8/1QK5/8/8/8/8/8 w - - 0 1",
        "text": {
          "en": "Practice the final net from this prepared position: Qb7 is checkmate. The queen gives check and covers a7 and b8; your king protects it from capture.",
          "es": "Practica la red final desde esta posición preparada: Qb7 es jaque mate. La dama da jaque y controla a7 y b8; tu rey la protege de la captura."
        },
        "moves": [
          "b6b7"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "Finish the job",
          "es": "Termina el trabajo"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "7k/8/5K2/6Q1/8/8/8/8 w - - 0 1",
            "text": {
              "en": "Find the queen check that is protected by your king. The king must have no safe escape.",
              "es": "Encuentra el jaque de dama que protege tu rey. El rey rival no debe tener una salida segura."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "Halfway there",
          "es": "A medio camino"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/5k2/8/3Q4/8/8/4K3 w - - 0 1",
            "text": {
              "en": "Box the king in and mate.",
              "es": "Encierra al rey y da mate."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "From scratch",
          "es": "Desde cero"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/4k3/8/8/8/4K2Q w - - 0 1",
            "text": {
              "en": "Checkmate the black king.",
              "es": "Da jaque mate al rey negro."
            },
            "goal": "win"
          }
        ]
      }
    ]
  },
  {
    "id": "rook-checkmate",
    "goal": "mate",
    "side": "w",
    "title": {
      "en": "Rook checkmate",
      "es": "Jaque mate con torre"
    },
    "intro": {
      "en": "Fence the king off with the rook, face it with your king, and check when the kings stand opposite.",
      "es": "Corta al rey con la torre, enfréntalo con tu rey y da jaque cuando estén frente a frente."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "8/8/8/4k3/8/8/8/R3K3 w - - 0 1",
        "text": {
          "en": "Cut the king off: take the a4 rank away.",
          "es": "Corta al rey: quítale la fila a4."
        },
        "moves": [
          "a1a4"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "Finish the job",
          "es": "Termina el trabajo"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "6k1/5R2/5K2/8/8/8/8/8 w - - 0 1",
            "text": {
              "en": "Mate in a few moves.",
              "es": "Da mate en pocas jugadas."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "Halfway there",
          "es": "A medio camino"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/4k3/8/4K3/8/8/R7 w - - 0 1",
            "text": {
              "en": "Push the king to the edge and mate.",
              "es": "Empuja al rey al borde y da mate."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "From scratch",
          "es": "Desde cero"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/4k3/8/8/8/R3K3 w - - 0 1",
            "text": {
              "en": "Checkmate the black king.",
              "es": "Da jaque mate al rey negro."
            },
            "goal": "win"
          }
        ]
      }
    ]
  },
  {
    "id": "two-rooks-checkmate",
    "goal": "mate",
    "side": "w",
    "title": {
      "en": "Two rooks checkmate",
      "es": "Mate con dos torres"
    },
    "intro": {
      "en": "The ladder: the rooks take turns pushing the king to the edge.",
      "es": "La escalera: las torres se turnan para empujar al rey al borde."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "8/8/8/3k4/8/8/8/R3K2R w - - 0 1",
        "text": {
          "en": "Push the king down a rank with the a-rook.",
          "es": "Empuja al rey una fila con la torre a."
        },
        "moves": [
          "a1a4"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "Finish the job",
          "es": "Termina el trabajo"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "k7/2R5/1R6/8/8/8/8/4K3 w - - 0 1",
            "text": {
              "en": "Finish the ladder mate.",
              "es": "Termina el mate en escalera."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "From scratch",
          "es": "Desde cero"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/3k4/8/8/8/R3K2R w - - 0 1",
            "text": {
              "en": "Mate with the ladder.",
              "es": "Da mate con la escalera."
            },
            "goal": "win"
          }
        ]
      }
    ]
  },
  {
    "id": "two-bishops-checkmate",
    "goal": "mate",
    "side": "w",
    "title": {
      "en": "Two bishops checkmate",
      "es": "Mate con dos alfiles"
    },
    "intro": {
      "en": "Side by side, the bishops sweep the king into a corner.",
      "es": "Juntos, los alfiles barren al rey hacia una esquina."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "8/8/8/3k4/8/8/8/2B1KB2 w - - 0 1",
        "text": {
          "en": "Place the bishops side by side to form a wall.",
          "es": "Coloca los alfiles juntos para formar una barrera."
        },
        "moves": [
          "f1d3"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "Finish the job",
          "es": "Termina el trabajo"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "k7/3B4/1K1B4/8/8/8/8/8 w - - 0 1",
            "text": {
              "en": "Mate the king in the corner.",
              "es": "Da mate al rey en la esquina."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "Halfway there",
          "es": "A medio camino"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/3k4/8/3BB3/4K3/8/8/8 w - - 0 1",
            "text": {
              "en": "Drive the king to a corner and mate.",
              "es": "Lleva al rey a una esquina y da mate."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "From scratch",
          "es": "Desde cero"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/3k4/8/8/8/2B1KB2 w - - 0 1",
            "text": {
              "en": "Checkmate with two bishops.",
              "es": "Da mate con dos alfiles."
            },
            "goal": "win"
          }
        ]
      }
    ]
  },
  {
    "id": "bishop-knight-checkmate",
    "goal": "mate",
    "side": "w",
    "title": {
      "en": "Bishop and knight checkmate",
      "es": "Mate de alfil y caballo"
    },
    "intro": {
      "en": "Push the king to the corner of the bishop color, then deliver mate with bishop and knight.",
      "es": "Empuja al rey a la esquina del color del alfil y da mate con alfil y caballo."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "5B1k/5K2/5N2/8/8/8/8/8 w - - 0 1",
        "text": {
          "en": "The king is trapped. Give mate.",
          "es": "El rey está atrapado. Da mate."
        },
        "moves": [
          "f8g7"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "In the right corner",
          "es": "En la esquina correcta"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "6k1/5N2/5K2/6B1/8/8/8/8 w - - 0 1",
            "text": {
              "en": "Finish the mate in the right corner.",
              "es": "Termina el mate en la esquina correcta."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "From the wrong corner",
          "es": "Desde la esquina equivocada"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "k7/3N4/2K5/3B4/8/8/8/8 w - - 0 1",
            "text": {
              "en": "Drive the king to the right corner and mate.",
              "es": "Lleva al rey a la esquina correcta y da mate."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "From scratch",
          "es": "Desde cero"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/3k4/8/8/8/2B1KN2 w - - 0 1",
            "text": {
              "en": "Checkmate with bishop and knight.",
              "es": "Da mate con alfil y caballo."
            },
            "goal": "win"
          }
        ]
      }
    ]
  },
  {
    "id": "promote-the-pawn",
    "goal": "promote",
    "side": "w",
    "title": {
      "en": "Promote the pawn",
      "es": "Coronar el peón"
    },
    "intro": {
      "en": "King and pawn against king: key squares, the opposition, and when the pawn goes through.",
      "es": "Rey y peón contra rey: casillas clave, oposición y cuándo corona el peón."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "8/8/4k3/8/4K3/4P3/8/8 w - - 0 1",
        "text": {
          "en": "Support the pawn with your king.",
          "es": "Apoya el peón con tu rey."
        },
        "moves": [
          "e4d4"
        ],
        "also": [
          "e4f4"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "King on a key square",
          "es": "Rey en casilla clave"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "4k3/8/4K3/4P3/8/8/8/8 w - - 0 1",
            "text": {
              "en": "Your king is on a key square. Promote the pawn.",
              "es": "Tu rey está en una casilla clave. Corona el peón."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "Take the opposition",
          "es": "Toma la oposición"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/3k4/8/3K4/3P4/8/8 w - - 0 1",
            "text": {
              "en": "Take the opposition and promote.",
              "es": "Toma la oposición y corona."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "King in front of the pawn",
          "es": "Rey delante del peón"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/4k3/8/8/4P3/4K3 w - - 0 1",
            "text": {
              "en": "Guide the pawn to promotion.",
              "es": "Guía el peón hasta coronar."
            },
            "goal": "win"
          }
        ]
      }
    ]
  },
  {
    "id": "stop-the-pawn",
    "goal": "draw",
    "side": "w",
    "title": {
      "en": "Stop the pawn",
      "es": "Detén el peón"
    },
    "intro": {
      "en": "You have the lone king. Take the opposition and hold the draw.",
      "es": "Tienes el rey solo. Toma la oposición y aguanta las tablas."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "8/8/8/3k4/8/3P4/3K4/8 w - - 0 1",
        "text": {
          "en": "Take the opposition to block the pawn.",
          "es": "Toma la oposición para bloquear el peón."
        },
        "moves": [
          "d2e3"
        ],
        "also": [
          "d2c3"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "Short defence",
          "es": "Defensa corta"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/4k3/8/4P3/4K3/8/8 b - - 0 1",
            "text": {
              "en": "Defend with Black. Hold the draw.",
              "es": "Defiende con negras. Aguanta las tablas."
            },
            "goal": "draw",
            "hold": 8
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "Longer defence",
          "es": "Defensa más larga"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/4k3/8/8/4P3/8/4K3/8 b - - 0 1",
            "text": {
              "en": "Hold the draw against the pawn.",
              "es": "Aguanta las tablas contra el peón."
            },
            "goal": "draw",
            "hold": 12
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "The long defence",
          "es": "La defensa larga"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "4k3/8/8/8/3P4/8/8/4K3 b - - 0 1",
            "text": {
              "en": "Find the drawing defence.",
              "es": "Encuentra la defensa de tablas."
            },
            "goal": "draw",
            "hold": 12
          }
        ]
      }
    ]
  },
  {
    "id": "lucena-position",
    "goal": "promote",
    "side": "w",
    "title": {
      "en": "Lucena position",
      "es": "La posición de Lucena"
    },
    "intro": {
      "en": "Rook and pawn against rook. Cut the king off, build a bridge with your rook and walk the pawn home.",
      "es": "Torre y peón contra torre. Corta al rey, construye un puente con tu torre y corona el peón."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1",
        "text": {
          "en": "Drive the enemy king away with a rook check.",
          "es": "Aleja al rey enemigo con un jaque de torre."
        },
        "moves": [
          "c1c4"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "Walk out behind the bridge",
          "es": "Sal detrás del puente"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "1K6/1P6/2k5/8/8/8/r7/2R5 w - - 0 1",
            "text": {
              "en": "Build the bridge and promote.",
              "es": "Construye el puente y corona."
            },
            "goal": "promote"
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "Build the bridge",
          "es": "Construye el puente"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1",
            "text": {
              "en": "Build the bridge and promote the pawn.",
              "es": "Construye el puente y corona el peón."
            },
            "goal": "promote"
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "From scratch",
          "es": "Desde cero"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "3K4/3P1k2/8/8/8/8/7r/4R3 w - - 0 1",
            "text": {
              "en": "Win the Lucena position.",
              "es": "Gana la posición de Lucena."
            },
            "goal": "promote"
          }
        ]
      }
    ]
  },
  {
    "id": "philidor-position",
    "goal": "draw",
    "side": "b",
    "title": {
      "en": "Philidor position",
      "es": "La posición de Philidor"
    },
    "intro": {
      "en": "Rook against rook and pawn. Keep your rook on the third rank; when the pawn steps up, check from behind.",
      "es": "Torre contra torre y peón. Mantén tu torre en la tercera fila; cuando el peón avance, da jaques por detrás."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "4k3/4P3/4K3/8/8/8/3r4/5R2 b - - 0 1",
        "text": {
          "en": "Go to the third rank to cut the king off.",
          "es": "Ve a la tercera fila para cortar al rey."
        },
        "moves": [
          "d2d3"
        ],
        "also": [
          "d2d6",
          "d2d1",
          "d2d4",
          "d2d5",
          "d2d7",
          "d2d8"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "Rook to the third rank",
          "es": "Torre a la tercera fila"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "4k3/4P3/4K3/8/8/8/3r4/5R2 b - - 0 1",
            "text": {
              "en": "Hold the draw with the Philidor defence.",
              "es": "Aguanta tablas con la defensa de Philidor."
            },
            "goal": "draw",
            "hold": 10
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "Checks from behind",
          "es": "Jaques por detrás"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "4k3/8/4P3/4K3/8/8/3r4/5R2 b - - 0 1",
            "text": {
              "en": "The pawn advanced. Check from behind and draw.",
              "es": "El peón avanzó. Da jaques por detrás y entabla."
            },
            "goal": "draw",
            "hold": 10
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "From the back rank",
          "es": "Desde la última fila"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "4k3/r7/4P3/4K3/8/8/8/5R2 b - - 0 1",
            "text": {
              "en": "Defend the Philidor position from the back.",
              "es": "Defiende la posición de Philidor desde atrás."
            },
            "goal": "draw",
            "hold": 12
          }
        ]
      }
    ]
  },
  {
    "id": "long-side-defence",
    "goal": "draw",
    "side": "w",
    "title": {
      "en": "Checks from the long side",
      "es": "Jaques por el lado largo"
    },
    "intro": {
      "en": "You have the rook, a pawn down. Keep your king on the short side and check from the long side.",
      "es": "Tienes la torre, un peón abajo. Mantén tu rey en el lado corto y da jaques por el lado largo."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "R7/5pk1/6p1/8/8/8/6K1/r7 w - - 0 1",
        "text": {
          "en": "Check from the side to keep the king away.",
          "es": "Da jaque lateral para mantener lejos al rey."
        },
        "moves": [
          "a8a7"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "To the long side",
          "es": "Al lado largo"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "R7/5K2/6k1/5P2/8/8/8/7r w - - 0 1",
            "text": {
              "en": "Take the rook to the long side and hold.",
              "es": "Lleva la torre al lado largo y aguanta."
            },
            "goal": "draw",
            "hold": 10
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "Checks from the side",
          "es": "Jaques laterales"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "6R1/8/6k1/5p2/5K2/8/8/r7 w - - 0 1",
            "text": {
              "en": "Give side checks and draw.",
              "es": "Da jaques laterales y entabla."
            },
            "goal": "draw",
            "hold": 10
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "The pawn left alone",
          "es": "El peón dejado solo"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "R7/8/8/5pk1/8/5K2/8/r7 w - - 0 1",
            "text": {
              "en": "Defend from the long side.",
              "es": "Defiende desde el lado largo."
            },
            "goal": "draw",
            "hold": 12
          }
        ]
      }
    ]
  },
  {
    "id": "rook-pawn-seventh",
    "goal": "promote",
    "side": "w",
    "title": {
      "en": "Rook's pawn on the 7th",
      "es": "Peón de torre en séptima"
    },
    "intro": {
      "en": "Your rook stands in front of the pawn on a7. Win with a check or the skewer Rh8.",
      "es": "Tu torre está delante del peón en a7. Gana con un jaque o la enfilada Th8."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "R7/P5k1/8/8/8/8/r7/4K3 w - - 0 1",
        "text": {
          "en": "Give a check to drive the king away.",
          "es": "Da jaque para alejar al rey."
        },
        "moves": [
          "a8g8"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "Check first",
          "es": "Jaque primero"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "R7/P4k2/8/8/8/8/8/r3K3 w - - 0 1",
            "text": {
              "en": "Win the rook-pawn ending.",
              "es": "Gana el final de peón de torre."
            },
            "goal": "promote"
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "The skewer",
          "es": "La enfilada"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "R7/P5k1/8/8/8/8/8/r3K3 w - - 0 1",
            "text": {
              "en": "Use the skewer idea.",
              "es": "Usa la idea de la enfilada."
            },
            "goal": "promote"
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "The passive rook",
          "es": "La torre pasiva"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "R7/P6k/8/8/8/8/8/r5K1 w - - 0 1",
            "text": {
              "en": "Win when the rook is passive.",
              "es": "Gana cuando la torre es pasiva."
            },
            "goal": "promote"
          }
        ]
      }
    ]
  },
  {
    "id": "vancura-position",
    "goal": "draw",
    "side": "b",
    "title": {
      "en": "Vancura position",
      "es": "La posición de Vancura"
    },
    "intro": {
      "en": "Rook against rook and rook's pawn. Attack the pawn from the side and keep your king on g7/h7.",
      "es": "Torre contra torre y peón de torre. Ataca el peón de lado y mantén tu rey en g7/h7."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "R7/5kPK/7r/8/8/8/8/8 b - - 0 1",
        "text": {
          "en": "Attack the pawn from the side.",
          "es": "Ataca el peón de lado."
        },
        "moves": [
          "h6g6"
        ],
        "also": [
          "h6h1",
          "h6h2",
          "h6h3",
          "h6h4",
          "h6h5"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "Attack from the side",
          "es": "Ataca de lado"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "R7/5kPK/7r/8/8/8/8/8 b - - 0 1",
            "text": {
              "en": "Hold the Vancura defence.",
              "es": "Aguanta la defensa de Vancura."
            },
            "goal": "draw",
            "hold": 10
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "Checks from the side",
          "es": "Jaques laterales"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "R7/6PK/5k1r/8/8/8/8/8 b - - 0 1",
            "text": {
              "en": "Keep checking and defending from the side.",
              "es": "Sigue dando jaques y defiende de lado."
            },
            "goal": "draw",
            "hold": 10
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "King to g7",
          "es": "Rey a g7"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "R7/6P1/5k1K/7r/8/8/8/8 b - - 0 1",
            "text": {
              "en": "Get your king to safety and draw.",
              "es": "Lleva tu rey a seguridad y entabla."
            },
            "goal": "draw",
            "hold": 12
          }
        ]
      }
    ]
  },
  {
    "id": "queen-vs-pawn",
    "goal": "win",
    "side": "w",
    "title": {
      "en": "Queen against a pawn",
      "es": "Dama contra un peón"
    },
    "intro": {
      "en": "The pawn is one step from queening. Check until the king blocks its own pawn, step your king closer, and repeat.",
      "es": "El peón está a un paso de coronar. Da jaques hasta que el rey bloquee su peón, acerca tu rey y repite."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "8/2P1k3/8/8/8/8/8/3QK3 w - - 0 1",
        "text": {
          "en": "Check the king to gain time.",
          "es": "Da jaque al rey para ganar tiempo."
        },
        "moves": [
          "d1e2"
        ],
        "also": [
          "d1d4",
          "d1h5",
          "d1a4",
          "d1b3"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "Knight's pawn",
          "es": "Peón de caballo"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/1P2k3/8/8/8/8/8/3QK3 w - - 0 1",
            "text": {
              "en": "Stop the knight pawn and win.",
              "es": "Detén el peón de caballo y gana."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "Centre pawn",
          "es": "Peón central"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/3Pk3/8/8/8/8/8/3QK3 w - - 0 1",
            "text": {
              "en": "Stop the centre pawn and win.",
              "es": "Detén el peón central y gana."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "Bishop's pawn, king close",
          "es": "Peón de alfil, rey cerca"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/5P1k/8/8/8/8/8/3Q1K2 w - - 0 1",
            "text": {
              "en": "Win against the bishop pawn.",
              "es": "Gana contra el peón de alfil."
            },
            "goal": "win"
          }
        ]
      }
    ]
  },
  {
    "id": "pawn-vs-queen",
    "goal": "draw",
    "side": "w",
    "title": {
      "en": "Pawn against a queen",
      "es": "Peón contra dama"
    },
    "intro": {
      "en": "You have the pawn on its 7th rank. With a rook's or bishop's pawn, run to the corner.",
      "es": "Tienes el peón en séptima. Con peón de torre o alfil, corre a la esquina."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "7k/5P2/6K1/8/8/8/8/1q6 w - - 0 1",
        "text": {
          "en": "Head for the corner where capture would be stalemate.",
          "es": "Ve a la esquina donde la captura sería ahogado."
        },
        "moves": [
          "g6h6"
        ],
        "also": [
          "g6g5"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "Into the corner",
          "es": "A la esquina"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "7k/5P2/6K1/8/8/8/8/1q6 w - - 0 1",
            "text": {
              "en": "Use the corner to draw.",
              "es": "Usa la esquina para entablar."
            },
            "goal": "draw",
            "hold": 10
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "Rook's pawn",
          "es": "Peón de torre"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "k7/2P5/K7/8/8/8/8/1q6 w - - 0 1",
            "text": {
              "en": "The rook's pawn draws in the corner.",
              "es": "El peón de torre entabla en la esquina."
            },
            "goal": "draw",
            "hold": 10
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "Back to the pawn",
          "es": "Vuelve al peón"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/5P1k/8/6K1/8/8/8/1q6 w - - 0 1",
            "text": {
              "en": "Get back to the pawn and hold.",
              "es": "Vuelve al peón y aguanta."
            },
            "goal": "draw",
            "hold": 12
          }
        ]
      }
    ]
  },
  {
    "id": "rook-vs-pawn",
    "goal": "win",
    "side": "w",
    "title": {
      "en": "Rook against a pawn",
      "es": "Torre contra un peón"
    },
    "intro": {
      "en": "Cut the king off from its pawn, bring your own king in, and win the pawn before it queens.",
      "es": "Corta al rey de su peón, acerca tu rey y gana el peón antes de que corone."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "8/8/8/8/4k3/4p3/8/4K2R w - - 0 1",
        "text": {
          "en": "Cut the king off along a rank.",
          "es": "Corta al rey por una fila."
        },
        "moves": [
          "h1h4"
        ],
        "also": [
          "h1h3",
          "h1h5"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "Cut off along a rank",
          "es": "Corte por fila"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/8/4k3/4p3/8/4K2R w - - 0 1",
            "text": {
              "en": "Stop the pawn and win it.",
              "es": "Detén el peón y gánalo."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "The diagonal approach",
          "es": "El acercamiento diagonal"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/2k5/4p3/8/4K3/7R w - - 0 1",
            "text": {
              "en": "Approach with the king and win.",
              "es": "Acércate con el rey y gana."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "Check first",
          "es": "Jaque primero"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/4k3/8/4p3/8/4K3/7R w - - 0 1",
            "text": {
              "en": "Use checks to win time and stop the pawn.",
              "es": "Usa jaques para ganar tiempo y detener el peón."
            },
            "goal": "win"
          }
        ]
      }
    ]
  },
  {
    "id": "pawn-vs-rook",
    "goal": "draw",
    "side": "w",
    "title": {
      "en": "Pawn against a rook",
      "es": "Peón contra torre"
    },
    "intro": {
      "en": "You have the pawn. Keep your king next to it, shoulder the enemy king away.",
      "es": "Tienes el peón. Mantén tu rey junto a él y aparta al rey enemigo."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "8/8/8/8/5k2/5P2/5K2/7r w - - 0 1",
        "text": {
          "en": "Stay with the pawn.",
          "es": "Quédate con el peón."
        },
        "moves": [
          "f2e2"
        ],
        "also": [
          "f2g2"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "Back to the pawn",
          "es": "Vuelve al peón"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/8/5k2/5P2/5K2/7r w - - 0 1",
            "text": {
              "en": "Keep the king near the pawn and draw.",
              "es": "Mantén el rey cerca del peón y entabla."
            },
            "goal": "draw",
            "hold": 10
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "Shoulder the king out",
          "es": "Aparta al rey"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/5k2/8/5P2/5K2/7r w - - 0 1",
            "text": {
              "en": "Use your king to shield the pawn.",
              "es": "Usa tu rey para proteger el peón."
            },
            "goal": "draw",
            "hold": 10
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "Promote to a knight",
          "es": "Corona a caballo"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/6k1/8/6P1/6K1/8/8/7r w - - 0 1",
            "text": {
              "en": "Know when to advance the pawn.",
              "es": "Sabe cuándo avanzar el peón."
            },
            "goal": "draw",
            "hold": 12
          }
        ]
      }
    ]
  },
  {
    "id": "wrong-bishop-win",
    "goal": "promote",
    "side": "w",
    "title": {
      "en": "Win with the wrong bishop",
      "es": "Ganar con el alfil malo"
    },
    "intro": {
      "en": "Bishop and rook's pawn: keep the enemy king out of the corner and promote.",
      "es": "Alfil y peón de torre: mantén al rey enemigo fuera de la esquina y corona."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "k7/8/1K6/8/8/B7/P7/8 w - - 0 1",
        "text": {
          "en": "Take control of b8 with the bishop.",
          "es": "Controla b8 con el alfil."
        },
        "moves": [
          "a3d6"
        ],
        "also": [
          "a3b4",
          "a3c5",
          "a3e7",
          "a3f8"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "The bishop takes b8",
          "es": "El alfil toma b8"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "k7/8/1K6/8/8/B7/P7/8 w - - 0 1",
            "text": {
              "en": "Control b8 and promote.",
              "es": "Controla b8 y corona."
            },
            "goal": "promote"
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "Your king takes the corner",
          "es": "Tu rey toma la esquina"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "1k6/8/1K6/8/8/B7/P7/8 w - - 0 1",
            "text": {
              "en": "Use your king and bishop to promote.",
              "es": "Usa tu rey y alfil para coronar."
            },
            "goal": "promote"
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "From scratch",
          "es": "Desde cero"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "k7/8/8/8/8/1K6/P7/4B3 w - - 0 1",
            "text": {
              "en": "Win this wrong-bishop ending.",
              "es": "Gana este final de alfil malo."
            },
            "goal": "promote"
          }
        ]
      }
    ]
  },
  {
    "id": "wrong-bishop-draw",
    "goal": "draw",
    "side": "w",
    "title": {
      "en": "Draw against the wrong bishop",
      "es": "Tablas contra el alfil malo"
    },
    "intro": {
      "en": "Get to the corner: once your king is there, nothing can drive it out.",
      "es": "Llega a la esquina: una vez allí, nada puede sacarte."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "k7/8/8/8/8/5b2/6P1/6K1 w - - 0 1",
        "text": {
          "en": "Run to the corner.",
          "es": "Corre a la esquina."
        },
        "moves": [
          "g1f1"
        ],
        "also": [
          "g1h1",
          "g1f2"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "Into the corner",
          "es": "A la esquina"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "k7/8/8/8/8/5b2/6P1/6K1 w - - 0 1",
            "text": {
              "en": "Reach the corner and draw.",
              "es": "Llega a la esquina y entabla."
            },
            "goal": "draw",
            "hold": 10
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "King in front of the pawn",
          "es": "Rey delante del peón"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "k7/8/8/8/8/5b2/6P1/5K2 w - - 0 1",
            "text": {
              "en": "Hold the corner.",
              "es": "Aguanta la esquina."
            },
            "goal": "draw",
            "hold": 10
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "Attack the pawn first",
          "es": "Ataca el peón primero"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "k7/8/8/8/8/8/5bP1/6K1 w - - 0 1",
            "text": {
              "en": "Stop the pawn and reach the corner.",
              "es": "Detén el peón y llega a la esquina."
            },
            "goal": "draw",
            "hold": 12
          }
        ]
      }
    ]
  },
  {
    "id": "queen-vs-rook",
    "goal": "win",
    "side": "w",
    "title": {
      "en": "Queen against rook",
      "es": "Dama contra torre"
    },
    "intro": {
      "en": "Press the rook back to its king, set up the Philidor position, and win the rook with a fork.",
      "es": "Empuja la torre hacia su rey, monta la posición de Philidor y gana la torre con un tenedor."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "8/8/3k4/8/8/3Q4/8/3r1K2 w - - 0 1",
        "text": {
          "en": "Check the king to separate it from the rook.",
          "es": "Da jaque al rey para separarlo de la torre."
        },
        "moves": [
          "d3d1"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "The rook has to leave",
          "es": "La torre debe salir"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/3k4/8/4Q3/8/3r1K2 w - - 0 1",
            "text": {
              "en": "Win the rook or mate.",
              "es": "Gana la torre o da mate."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "Give the move away",
          "es": "Cede el turno"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/3k4/8/4Q3/8/8/3r1K2 w - - 0 1",
            "text": {
              "en": "Put the defender in zugzwang.",
              "es": "Pon al defensor en zugzwang."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "Break the third-rank defence",
          "es": "Rompe la defensa en tercera"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/4k3/8/8/4Q3/r3K3 w - - 0 1",
            "text": {
              "en": "Win the queen vs rook ending.",
              "es": "Gana el final de dama contra torre."
            },
            "goal": "win"
          }
        ]
      }
    ]
  },
  {
    "id": "bishop-vs-rook",
    "goal": "draw",
    "side": "w",
    "title": {
      "en": "Bishop against a rook",
      "es": "Alfil contra torre"
    },
    "intro": {
      "en": "Run your king to the corner of the other colour, keep the bishop close.",
      "es": "Lleva tu rey a la esquina del color opuesto y mantén el alfil cerca."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "8/8/8/8/4k3/8/4b3/4K2r w - - 0 1",
        "text": {
          "en": "Keep the king in the safe corner color.",
          "es": "Mantén el rey en la esquina segura."
        },
        "moves": [
          "e1d2"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "Head for the right corner",
          "es": "Ve a la esquina correcta"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/8/2k5/8/2K2B2/7r w - - 0 1",
            "text": {
              "en": "Find the safe corner and draw.",
              "es": "Encuentra la esquina segura y entabla."
            },
            "goal": "draw",
            "hold": 10
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "From the wrong corner",
          "es": "Desde la esquina equivocada"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/8/4k3/8/4b3/4K2r w - - 0 1",
            "text": {
              "en": "Escape to the right corner.",
              "es": "Escapa a la esquina correcta."
            },
            "goal": "draw",
            "hold": 10
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "Check with the bishop",
          "es": "Jaque con el alfil"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/8/4k3/8/4b3/4K2r w - - 0 1",
            "text": {
              "en": "Use bishop checks and draw.",
              "es": "Usa jaques de alfil y entabla."
            },
            "goal": "draw",
            "hold": 12
          }
        ]
      }
    ]
  },
  {
    "id": "knight-vs-rook",
    "goal": "draw",
    "side": "w",
    "title": {
      "en": "Knight against a rook",
      "es": "Caballo contra torre"
    },
    "intro": {
      "en": "Keep the knight next to your king: a knight left on its own gets hunted down.",
      "es": "Mantén el caballo junto a tu rey: un caballo solo es cazado."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "8/8/8/8/4k3/8/4n3/4K2r w - - 0 1",
        "text": {
          "en": "Keep king and knight together.",
          "es": "Mantén rey y caballo juntos."
        },
        "moves": [
          "e1d2"
        ],
        "also": [
          "e1f2"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "The knight to the king",
          "es": "El caballo hacia el rey"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/8/4k3/8/4n3/4K2r w - - 0 1",
            "text": {
              "en": "Keep the pieces together and draw.",
              "es": "Mantén las piezas juntas y entabla."
            },
            "goal": "draw",
            "hold": 10
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "A check on the way back",
          "es": "Un jaque al volver"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/3k4/8/8/3n4/3K3r w - - 0 1",
            "text": {
              "en": "Defend the knight and hold.",
              "es": "Defiende el caballo y aguanta."
            },
            "goal": "draw",
            "hold": 10
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "The king to the knight",
          "es": "El rey hacia el caballo"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/5k2/8/4n3/8/4K2r w - - 0 1",
            "text": {
              "en": "Bring the king to the knight.",
              "es": "Lleva el rey hacia el caballo."
            },
            "goal": "draw",
            "hold": 12
          }
        ]
      }
    ]
  },
  {
    "id": "knight-vs-pawn",
    "goal": "draw",
    "side": "w",
    "title": {
      "en": "Knight against a pawn",
      "es": "Caballo contra un peón"
    },
    "intro": {
      "en": "Stop the pawn alone: guard the queening square and give the knight for the pawn if you must.",
      "es": "Detén el peón solo: guarda la casilla de coronación y entrega el caballo si hace falta."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "8/8/8/8/8/5N2/4p3/4K2k w - - 0 1",
        "text": {
          "en": "Block or take the pawn in time.",
          "es": "Bloquea o toma el peón a tiempo."
        },
        "moves": [
          "f3d2"
        ],
        "also": [
          "f3g1"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "On the queening square",
          "es": "En la casilla de coronación"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/8/8/5n2/4p3/4K2k w - - 0 1",
            "text": {
              "en": "Stop the pawn.",
              "es": "Detén el peón."
            },
            "goal": "draw",
            "hold": 8
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "Rook's pawn",
          "es": "Peón de torre"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/8/8/7N/6p1/6Kk w - - 0 1",
            "text": {
              "en": "Stop the rook's pawn.",
              "es": "Detén el peón de torre."
            },
            "goal": "draw",
            "hold": 8
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "The long way back",
          "es": "El largo regreso"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/8/8/N7/3p4/3K3k w - - 0 1",
            "text": {
              "en": "Race back and draw.",
              "es": "Vuelve a tiempo y entabla."
            },
            "goal": "draw",
            "hold": 8
          }
        ]
      }
    ]
  },
  {
    "id": "triangulation",
    "goal": "promote",
    "side": "w",
    "title": {
      "en": "Triangulation",
      "es": "Triangulación"
    },
    "intro": {
      "en": "Your king walks a triangle to lose a move. The same position comes back, but now your opponent must give way.",
      "es": "Tu rey camina un triángulo para perder un tiempo. Vuelve la misma posición, pero ahora el rival debe ceder."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "8/8/8/1p1k1p2/1P3P2/3K4/8/8 w - - 0 1",
        "text": {
          "en": "Lose a move by triangulation.",
          "es": "Pierde un tiempo por triangulación."
        },
        "moves": [
          "d3e3",
          "d5c4",
          "e3d2"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "Your opponent has to give way",
          "es": "Tu rival debe ceder"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/8/1p1k1p2/1P3P2/4K3/8/8 w - - 0 1",
            "text": {
              "en": "Use triangulation and win.",
              "es": "Usa la triangulación y gana."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "Lose a move",
          "es": "Pierde un tiempo"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/4k3/1p3p2/1P3P2/4K3/8/8 w - - 0 1",
            "text": {
              "en": "Lose a tempo and break through.",
              "es": "Pierde un tiempo y entra."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "From afar",
          "es": "Desde lejos"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/5k2/8/1p3p2/1P3P2/5K2/8/8 w - - 0 1",
            "text": {
              "en": "Find the triangulation plan.",
              "es": "Encuentra el plan de triangulación."
            },
            "goal": "win"
          }
        ]
      }
    ]
  },
  {
    "id": "trebuchet",
    "goal": "promote",
    "side": "w",
    "title": {
      "en": "The trébuchet",
      "es": "El trebuchet"
    },
    "intro": {
      "en": "Two pawns block each other and each king attacks the enemy pawn. Whoever has to move loses their own.",
      "es": "Dos peones se bloquean y cada rey ataca el peón enemigo. Quien mueve pierde el suyo."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "8/8/8/1p1k4/1P6/2K5/8/8 w - - 0 1",
        "text": {
          "en": "Put your opponent in the trebuchet.",
          "es": "Pon a tu rival en el trebuchet."
        },
        "moves": [
          "c3d3"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "Your opponent has to give way",
          "es": "Tu rival debe ceder"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/4k3/1p6/1P6/4K3/8/8 w - - 0 1",
            "text": {
              "en": "Win the trebuchet.",
              "es": "Gana el trebuchet."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "Wait a move",
          "es": "Espera un tiempo"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/5k2/1p6/1P6/5K2/8/8 w - - 0 1",
            "text": {
              "en": "Reach the trebuchet with the opponent to move.",
              "es": "Llega al trebuchet con el rival al turno."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "From afar",
          "es": "Desde lejos"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/5k2/8/1p6/1P6/8/5K2/8 w - - 0 1",
            "text": {
              "en": "Navigate to the trebuchet.",
              "es": "Navega hasta el trebuchet."
            },
            "goal": "win"
          }
        ]
      }
    ]
  },
  {
    "id": "outside-passed-pawn",
    "goal": "promote",
    "side": "w",
    "title": {
      "en": "The outside passed pawn",
      "es": "El peón pasado alejado"
    },
    "intro": {
      "en": "Run the outside pawn: the enemy king must chase it, and your king wins the other side.",
      "es": "Corre el peón alejado: el rey enemigo debe perseguirlo y tu rey gana el otro lado."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "8/5k2/8/5p2/1P6/5K2/8/8 w - - 0 1",
        "text": {
          "en": "Push the outside passed pawn.",
          "es": "Empuja el peón pasado alejado."
        },
        "moves": [
          "b4b5"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "The decoy",
          "es": "El señuelo"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/5k2/8/5p2/1P6/5K2/8/8 w - - 0 1",
            "text": {
              "en": "Use the outside pawn as a decoy.",
              "es": "Usa el peón alejado como señuelo."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "Just in time",
          "es": "Justo a tiempo"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/6k1/8/5p2/1P6/6K1/8/8 w - - 0 1",
            "text": {
              "en": "Win the race with the outside passer.",
              "es": "Gana la carrera con el pasado alejado."
            },
            "goal": "win"
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "The king first",
          "es": "El rey primero"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "8/8/5k2/5p2/1P6/8/5K2/8 w - - 0 1",
            "text": {
              "en": "Combine king activity and the outside passer.",
              "es": "Combina actividad del rey y el pasado alejado."
            },
            "goal": "win"
          }
        ]
      }
    ]
  },
  {
    "id": "reti-manoeuvre",
    "goal": "draw",
    "side": "w",
    "title": {
      "en": "The Réti manoeuvre",
      "es": "La maniobra de Réti"
    },
    "intro": {
      "en": "Your king looks too far from both pawns. Walk the diagonal to catch the enemy pawn or support yours.",
      "es": "Tu rey parece lejos de ambos peones. Camina por la diagonal para alcanzar el peón enemigo o apoyar el tuyo."
    },
    "lesson": [
      {
        "kind": "puzzle",
        "fen": "7K/8/k1P5/7p/8/8/8/8 w - - 0 1",
        "text": {
          "en": "Go down the diagonal: two goals at once.",
          "es": "Baja por la diagonal: dos objetivos a la vez."
        },
        "moves": [
          "h8g7"
        ]
      }
    ],
    "levels": [
      {
        "id": "l1",
        "n": 1,
        "name": {
          "en": "Support your pawn",
          "es": "Apoya tu peón"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "7K/8/k1P5/7p/8/8/8/8 w - - 0 1",
            "text": {
              "en": "Draw with the Reti manoeuvre.",
              "es": "Entabla con la maniobra de Réti."
            },
            "goal": "draw",
            "hold": 10
          }
        ]
      },
      {
        "id": "l2",
        "n": 2,
        "name": {
          "en": "Two jobs at once",
          "es": "Dos tareas a la vez"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "7K/8/2p5/8/8/7k/6P1/8 w - - 0 1",
            "text": {
              "en": "Use the diagonal to do two jobs.",
              "es": "Usa la diagonal para hacer dos tareas."
            },
            "goal": "draw",
            "hold": 10
          }
        ]
      },
      {
        "id": "l3",
        "n": 3,
        "name": {
          "en": "From scratch",
          "es": "Desde cero"
        },
        "steps": [
          {
            "kind": "practice",
            "fen": "7K/8/8/8/8/1k5p/7P/8 w - - 0 1",
            "text": {
              "en": "Find the Reti idea.",
              "es": "Encuentra la idea de Réti."
            },
            "goal": "draw",
            "hold": 10
          }
        ]
      }
    ]
  }
]
