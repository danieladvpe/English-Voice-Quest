import type { Exercise, ExerciseType, Lesson, Unit } from '../types'

// =====================================================================
// Metadados leves das unidades (sem textos de exercícios) + loaders
// dinâmicos por unidade via import() para code-splitting no Vite.
// =====================================================================

export interface LessonMeta {
  id: string
  unitId: string
  title: string
  description: string
  exerciseCount: number
  counts: Partial<Record<ExerciseType, number>>
}

export interface UnitMeta {
  id: string
  number: number
  title: string
  description: string
  color: Unit['color']
  comingSoon?: boolean
  lessons: LessonMeta[]
}

export const UNITS_META: UnitMeta[] = [
  {
    "id": "u1",
    "number": 1,
    "title": "Sobrevivência & Cumprimentos",
    "description": "A1 · Cumprimente, apresente-se e sobreviva às primeiras conversas.",
    "color": "green",
    "lessons": [
      {
        "id": "u1-l1",
        "unitId": "u1",
        "title": "Hello & Goodbye",
        "description": "Cumprimentos e apresentações",
        "exerciseCount": 5,
        "counts": {
          "listening": 2,
          "speaking": 2,
          "roleplay": 1
        }
      },
      {
        "id": "u1-l2",
        "unitId": "u1",
        "title": "Polite Phrases",
        "description": "Por favor, obrigado e pedir ajuda",
        "exerciseCount": 5,
        "counts": {
          "listening": 2,
          "speaking": 2,
          "roleplay": 1
        }
      },
      {
        "id": "u1-l3",
        "unitId": "u1",
        "title": "Small Talk",
        "description": "De onde você é e o que faz",
        "exerciseCount": 5,
        "counts": {
          "listening": 2,
          "roleplay": 2,
          "speaking": 1
        }
      }
    ]
  },
  {
    "id": "u2",
    "number": 2,
    "title": "Cafeteria & Restaurante",
    "description": "A1 · Peça um café, faça pedidos e pague a conta.",
    "color": "blue",
    "lessons": [
      {
        "id": "u2-l1",
        "unitId": "u2",
        "title": "Ordering Coffee",
        "description": "Pedindo no balcão da cafeteria",
        "exerciseCount": 5,
        "counts": {
          "listening": 2,
          "speaking": 2,
          "roleplay": 1
        }
      },
      {
        "id": "u2-l2",
        "unitId": "u2",
        "title": "At the Table",
        "description": "Cardápio, pedidos e restrições",
        "exerciseCount": 5,
        "counts": {
          "listening": 2,
          "roleplay": 2,
          "speaking": 1
        }
      },
      {
        "id": "u2-l3",
        "unitId": "u2",
        "title": "The Check, Please",
        "description": "Pagando, gorjeta e elogios",
        "exerciseCount": 5,
        "counts": {
          "speaking": 2,
          "listening": 2,
          "roleplay": 1
        }
      }
    ]
  },
  {
    "id": "u3",
    "number": 3,
    "title": "Aeroporto, Hotel & Imigração",
    "description": "A2 · Check-in, imigração e hospedagem sem sustos.",
    "color": "purple",
    "lessons": [
      {
        "id": "u3-l1",
        "unitId": "u3",
        "title": "Airport Check-in",
        "description": "Balcão da companhia e avisos de embarque",
        "exerciseCount": 5,
        "counts": {
          "listening": 3,
          "roleplay": 1,
          "speaking": 1
        }
      },
      {
        "id": "u3-l2",
        "unitId": "u3",
        "title": "Immigration",
        "description": "Respondendo ao oficial de imigração",
        "exerciseCount": 5,
        "counts": {
          "roleplay": 2,
          "speaking": 1,
          "listening": 2
        }
      },
      {
        "id": "u3-l3",
        "unitId": "u3",
        "title": "Hotel Check-in",
        "description": "Reserva, quarto e problemas",
        "exerciseCount": 5,
        "counts": {
          "speaking": 2,
          "listening": 2,
          "roleplay": 1
        }
      }
    ]
  },
  {
    "id": "u4",
    "number": 4,
    "title": "Cidade, Direções & Compras",
    "description": "A2 · Peça direções, use o transporte e faça compras.",
    "color": "green",
    "lessons": [
      {
        "id": "u4-l1",
        "unitId": "u4",
        "title": "Asking for Directions",
        "description": "Encontrando o caminho",
        "exerciseCount": 5,
        "counts": {
          "listening": 3,
          "speaking": 1,
          "roleplay": 1
        }
      },
      {
        "id": "u4-l2",
        "unitId": "u4",
        "title": "Public Transport",
        "description": "Ônibus, metrô e passagens",
        "exerciseCount": 5,
        "counts": {
          "listening": 2,
          "roleplay": 1,
          "speaking": 2
        }
      },
      {
        "id": "u4-l3",
        "unitId": "u4",
        "title": "Shopping",
        "description": "Tamanhos, provador e caixa",
        "exerciseCount": 5,
        "counts": {
          "roleplay": 2,
          "listening": 2,
          "speaking": 1
        }
      }
    ]
  },
  {
    "id": "u5",
    "number": 5,
    "title": "Trabalho, Reuniões & Networking",
    "description": "B1 · Apresente-se no trabalho, opine em reuniões e faça contatos.",
    "color": "blue",
    "lessons": [
      {
        "id": "u5-l1",
        "unitId": "u5",
        "title": "At the Office",
        "description": "Apresentando sua função",
        "exerciseCount": 5,
        "counts": {
          "speaking": 2,
          "roleplay": 1,
          "listening": 2
        }
      },
      {
        "id": "u5-l2",
        "unitId": "u5",
        "title": "Meetings",
        "description": "Pauta, opiniões e follow-up",
        "exerciseCount": 5,
        "counts": {
          "listening": 2,
          "speaking": 1,
          "roleplay": 2
        }
      },
      {
        "id": "u5-l3",
        "unitId": "u5",
        "title": "Networking",
        "description": "Conhecendo pessoas em eventos",
        "exerciseCount": 5,
        "counts": {
          "roleplay": 1,
          "speaking": 2,
          "listening": 2
        }
      }
    ]
  },
  {
    "id": "u6",
    "number": 6,
    "title": "Histórias, Experiências & Planos",
    "description": "B1 · Conte experiências, narre histórias e fale do futuro.",
    "color": "purple",
    "lessons": [
      {
        "id": "u6-l1",
        "unitId": "u6",
        "title": "Past Experiences",
        "description": "Have you ever…? Experiências de vida",
        "exerciseCount": 5,
        "counts": {
          "listening": 2,
          "roleplay": 1,
          "speaking": 2
        }
      },
      {
        "id": "u6-l2",
        "unitId": "u6",
        "title": "Telling a Story",
        "description": "Narrando o que aconteceu",
        "exerciseCount": 5,
        "counts": {
          "listening": 2,
          "speaking": 1,
          "roleplay": 2
        }
      },
      {
        "id": "u6-l3",
        "unitId": "u6",
        "title": "Future Plans",
        "description": "Planos, metas e intenções",
        "exerciseCount": 5,
        "counts": {
          "roleplay": 1,
          "listening": 2,
          "speaking": 2
        }
      }
    ]
  },
  {
    "id": "u7",
    "number": 7,
    "title": "Negociações, Conflitos & Resolução de Problemas",
    "description": "B2 · Negocie prazos, contorne impasses e resolva crises com diplomacia.",
    "color": "green",
    "lessons": [
      {
        "id": "u7-l1",
        "unitId": "u7",
        "title": "Negotiating Terms",
        "description": "Buscando acordos ganha-ganha",
        "exerciseCount": 5,
        "counts": {
          "listening": 2,
          "speaking": 2,
          "roleplay": 1
        }
      },
      {
        "id": "u7-l2",
        "unitId": "u7",
        "title": "Handling Conflicts",
        "description": "Desarmando tensões no trabalho",
        "exerciseCount": 5,
        "counts": {
          "speaking": 2,
          "listening": 2,
          "roleplay": 1
        }
      },
      {
        "id": "u7-l3",
        "unitId": "u7",
        "title": "Troubleshooting Under Pressure",
        "description": "Lidando com imprevistos e falhas técnicas",
        "exerciseCount": 5,
        "counts": {
          "listening": 2,
          "roleplay": 1,
          "speaking": 2
        }
      }
    ]
  },
  {
    "id": "u8",
    "number": 8,
    "title": "Phrasal Verbs & Expressões do Cotidiano Nativo",
    "description": "B2 · Domine os phrasal verbs e expressões idiomáticas mais usados por nativos.",
    "color": "blue",
    "lessons": [
      {
        "id": "u8-l1",
        "unitId": "u8",
        "title": "Everyday Phrasal Verbs",
        "description": "Verbos compostos essenciais na rotina",
        "exerciseCount": 5,
        "counts": {
          "listening": 2,
          "speaking": 2,
          "roleplay": 1
        }
      },
      {
        "id": "u8-l2",
        "unitId": "u8",
        "title": "Work & Productivity Idioms",
        "description": "Expressões naturais do ambiente profissional",
        "exerciseCount": 5,
        "counts": {
          "speaking": 2,
          "listening": 2,
          "roleplay": 1
        }
      },
      {
        "id": "u8-l3",
        "unitId": "u8",
        "title": "Social & Casual Expressions",
        "description": "Soando natural em conversas informais",
        "exerciseCount": 5,
        "counts": {
          "listening": 2,
          "roleplay": 1,
          "speaking": 2
        }
      }
    ]
  },
  {
    "id": "u9",
    "number": 9,
    "title": "Argumentação, Debate & Persuasão",
    "description": "C1 · Estruture argumentos sólidos, rebata objeções e persuada com elegância.",
    "color": "purple",
    "lessons": [
      {
        "id": "u9-l1",
        "unitId": "u9",
        "title": "Structuring an Argument",
        "description": "Defendendo teses com clareza e evidências",
        "exerciseCount": 5,
        "counts": {
          "listening": 2,
          "speaking": 2,
          "roleplay": 1
        }
      },
      {
        "id": "u9-l2",
        "unitId": "u9",
        "title": "Counterarguments & Nuance",
        "description": "Refutando com diplomacia e precisão",
        "exerciseCount": 5,
        "counts": {
          "speaking": 2,
          "listening": 2,
          "roleplay": 1
        }
      },
      {
        "id": "u9-l3",
        "unitId": "u9",
        "title": "The Art of Persuasion",
        "description": "Conquistando adesão de decisores",
        "exerciseCount": 5,
        "counts": {
          "listening": 2,
          "roleplay": 1,
          "speaking": 2
        }
      }
    ]
  },
  {
    "id": "u10",
    "number": 10,
    "title": "Inglês Executivo, Jurídico & Apresentações Formais",
    "description": "C1 · Conduza reuniões de conselho, analise cláusulas contratuais e apresente em alto nível.",
    "color": "green",
    "lessons": [
      {
        "id": "u10-l1",
        "unitId": "u10",
        "title": "Executive Presentations",
        "description": "Comunicação clara para liderança e conselho",
        "exerciseCount": 5,
        "counts": {
          "speaking": 2,
          "listening": 2,
          "roleplay": 1
        }
      },
      {
        "id": "u10-l2",
        "unitId": "u10",
        "title": "Legal & Contractual English",
        "description": "Termos contratuais, compliance e responsabilidade",
        "exerciseCount": 5,
        "counts": {
          "listening": 2,
          "speaking": 2,
          "roleplay": 1
        }
      },
      {
        "id": "u10-l3",
        "unitId": "u10",
        "title": "Stakeholder & Crisis Communication",
        "description": "Transparência e liderança sob escrutínio",
        "exerciseCount": 5,
        "counts": {
          "listening": 2,
          "speaking": 2,
          "roleplay": 1
        }
      }
    ]
  },
  {
    "id": "u11",
    "number": 11,
    "title": "Nuances, Idiomatismos Complexos & Fala Rápida",
    "description": "C2 · Capte sutilezas, ironia fina, inversões estilísticas e expressões avançadas.",
    "color": "blue",
    "lessons": [
      {
        "id": "u11-l1",
        "unitId": "u11",
        "title": "Subtlety, Hedging & Diplomacy",
        "description": "Dizendo muito nas entrelinhas",
        "exerciseCount": 5,
        "counts": {
          "listening": 2,
          "speaking": 2,
          "roleplay": 1
        }
      },
      {
        "id": "u11-l2",
        "unitId": "u11",
        "title": "Advanced Idioms & Inversions",
        "description": "Estruturas enfáticas de nível nativo culto",
        "exerciseCount": 5,
        "counts": {
          "speaking": 2,
          "listening": 2,
          "roleplay": 1
        }
      },
      {
        "id": "u11-l3",
        "unitId": "u11",
        "title": "Fast Native Speech & Collocations",
        "description": "Colocações avançadas e ritmo natural acelerado",
        "exerciseCount": 5,
        "counts": {
          "listening": 2,
          "speaking": 2,
          "roleplay": 1
        }
      }
    ]
  },
  {
    "id": "u12",
    "number": 12,
    "title": "Maestria — Simulações de Alta Complexidade",
    "description": "C2 · Domínio pleno em pitches globais, entrevistas executivas e discursos de liderança.",
    "color": "purple",
    "lessons": [
      {
        "id": "u12-l1",
        "unitId": "u12",
        "title": "Global Pitch & Venture Capital",
        "description": "Defendendo visão, tração e valuation",
        "exerciseCount": 5,
        "counts": {
          "speaking": 2,
          "listening": 2,
          "roleplay": 1
        }
      },
      {
        "id": "u12-l2",
        "unitId": "u12",
        "title": "C-Level Executive Interview",
        "description": "Articulando liderança, cultura e tomada de decisão",
        "exerciseCount": 5,
        "counts": {
          "roleplay": 1,
          "listening": 2,
          "speaking": 2
        }
      },
      {
        "id": "u12-l3",
        "unitId": "u12",
        "title": "Keynote & Thought Leadership",
        "description": "Inspirando audiências globais com eloquência",
        "exerciseCount": 5,
        "counts": {
          "speaking": 2,
          "listening": 2,
          "roleplay": 1
        }
      }
    ]
  }
]

/** Lista linear leve de lições, usada para calcular desbloqueios sem carregar os exercícios. */
export const ALL_LESSON_METAS: LessonMeta[] = UNITS_META.flatMap((u) => u.lessons)

export function findLessonMeta(lessonId: string): { lesson: LessonMeta; unit: UnitMeta } | undefined {
  for (const unit of UNITS_META) {
    const lesson = unit.lessons.find((l) => l.id === lessonId)
    if (lesson) return { lesson, unit }
  }
  return undefined
}

const UNIT_LOADERS: Record<string, () => Promise<{ default: Unit }>> = {
  u1: () => import('./units/u1'),
  u2: () => import('./units/u2'),
  u3: () => import('./units/u3'),
  u4: () => import('./units/u4'),
  u5: () => import('./units/u5'),
  u6: () => import('./units/u6'),
  u7: () => import('./units/u7'),
  u8: () => import('./units/u8'),
  u9: () => import('./units/u9'),
  u10: () => import('./units/u10'),
  u11: () => import('./units/u11'),
  u12: () => import('./units/u12'),
}

const unitCache = new Map<string, Unit>()

/** Carrega uma unidade sob demanda (com cache em memória). */
export async function loadUnit(unitId: string): Promise<Unit | undefined> {
  const cached = unitCache.get(unitId)
  if (cached) return cached
  const loader = UNIT_LOADERS[unitId]
  if (!loader) return undefined
  const mod = await loader()
  unitCache.set(unitId, mod.default)
  return mod.default
}

/** Carrega uma lição específica puxando apenas o chunk da unidade correspondente. */
export async function loadLesson(lessonId: string): Promise<{ lesson: Lesson; unit: Unit } | undefined> {
  const meta = findLessonMeta(lessonId)
  if (!meta) return undefined
  const unit = await loadUnit(meta.unit.id)
  if (!unit) return undefined
  const lesson = unit.lessons.find((l) => l.id === lessonId)
  return lesson ? { lesson, unit } : undefined
}

/** Carrega apenas as unidades necessárias para uma lista de IDs de exercícios (ex.: Revisão SRS). */
export async function loadExercisesByIds(exerciseIds: string[]): Promise<Exercise[]> {
  const unitIds = new Set<string>()
  for (const id of exerciseIds) {
    const match = /^(u\d+)-/.exec(id)
    if (match) unitIds.add(match[1])
  }
  const loadedUnits = await Promise.all(Array.from(unitIds).map((uid) => loadUnit(uid)))
  const byId = new Map<string, Exercise>()
  for (const unit of loadedUnits) {
    if (!unit) continue
    for (const lesson of unit.lessons) {
      for (const ex of lesson.exercises) {
        byId.set(ex.id, ex)
      }
    }
  }
  return exerciseIds.map((id) => byId.get(id)).filter((ex): ex is Exercise => !!ex)
}
