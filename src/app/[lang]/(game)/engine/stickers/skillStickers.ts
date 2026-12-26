import type { TSkillName } from '../arena/Skills.ts'
import { eyes, monitor, mouth } from './parts.ts'
import { circle, dot, path, stroke, type IShape } from './shapes.ts'

export const SKILL_STICKERS: Record<TSkillName, IShape[]> = {
  spam: [
    ...monitor([
      ...eyes([50, 32]),
      ...mouth([49, 41], 0.75),
    ]),
  ],
  direct: [
    path('M30 8l46 4v78l-46 4z', 'brown'),
    path('M12 6h18v90H12z', 'dark', 4.5),
    circle([68, 52, 3.5], 'yellow', 3.5),
    path('M4 78c12-2 14-14 24-12l5 9c10 3 23 4 23 14l-1 5H5z', 'red'),
    stroke('M27 72l7-4M33 77l6-5', 3),
  ],
  sick: [
    circle([50, 54, 35], 'green'),
    path('M21 36c4-24 52-26 58-2-20-7-40-6-58 2z', 'sky'),
    circle([53, 13, 6], 'sky', 4.5),
    stroke('M30 48l14 3M70 46l-13 5', 4.5),
    dot([38, 56, 3.5]),
    dot([63, 56, 3.5]),
    stroke('M36 75q12-9 25-1', 4.5),
    path('M55 70l31 12-3 7-31-13z', 'white', 4),
    stroke('M66 78l16 7', 3),
  ],
  move: [
    stroke('M46 44c-3-10-14-6-13-16M56 44V14c0-9 14-9 14 0v30M70 34c9 1 11-5 10-12M46 34c4 2 8 2 10 1', 9),
    path('M55 46V15c0-9 15-9 15 0v31z', 'green', 4.5),
    stroke('M60 20v5M65 27v5M60 34v5', 3),
    path('M12 46l76-3-3 46-70 3z', 'cardboard'),
    path('M12 46L4 58l12 4M88 43l9 11-11 5', 'cardboard', 4.5),
    stroke('M44 45l1 14h11l1-14'),
  ],
}
