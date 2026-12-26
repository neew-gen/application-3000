import { useOpenCombos } from '../combos'
import { isCombo, recipeOf } from '../engine/combos'
import { UPGRADE_STICKERS } from '../engine/stickers/upgradeStickers'
import type { TUpgradeId } from '../engine/upgrades'
import { fill } from '@/i18n/fill'
import type { IUpgradeTexts, TGameTexts, TPageTexts } from '@/i18n/ru'
import { KeyHint } from '@/components/KeyHint'
import { ModalWindow } from '@/components/ModalWindow'
import { ComboRecipe } from './ComboRecipe'
import { Sticker } from './Sticker'
import { TakenCards } from './TakenCards'

interface IProps {
  texts: TPageTexts
  upgrades: TGameTexts['upgrades']
  /** Not set when the cards are from the benefits found on the map. */
  level?: number
  choices: TUpgradeId[]
  taken: TUpgradeId[]
  onChoose: (id: TUpgradeId) => void
}

const CARD = 'relative flex flex-col items-center gap-2 rounded-2xl border-5 border-ink p-4 text-center shadow-[0_6px_0_var(--color-ink)] '
  + 'transition-[rotate,translate] duration-100 hover:-translate-y-1 hover:-rotate-1 sm:min-h-65 short:min-h-0 short:gap-1 short:px-1.5 short:py-2.5 '
  + 'narrow:min-h-0! narrow:flex-row narrow:gap-4 narrow:py-3 narrow:text-left'

const BADGE = 'absolute top-3 left-3 rounded-lg px-2.5 py-1 text-sm font-bold short:top-1.5 short:left-1.5 short:rounded-md short:px-1.5 short:py-0.5 short:text-[10px]'

const LOOKS = {
  usual: 'bg-sky hover:bg-highlight focus-visible:bg-highlight',
  repeated: 'bg-quiet hover:bg-highlight focus-visible:bg-highlight',
  golden: 'bg-menu hover:bg-highlight focus-visible:bg-highlight',
}

const lookOf = (id: TUpgradeId, taken: TUpgradeId[]) => {
  if (isCombo(id)) return LOOKS.golden
  return taken.includes(id) ? LOOKS.repeated : LOOKS.usual
}
/** In a narrow window the picture stands on the left, right under the mark. */
const STICKER = { usual: 'size-24 short:size-13 narrow:size-20', marked: 'size-24 short:size-13 narrow:mt-6 narrow:size-20' }

export function LevelWindow({ texts, upgrades, level, choices, taken, onChoose }: IProps) {
  const openCombos = useOpenCombos()
  const heading = level ? fill(texts.levelUp, { n: level }) : texts.benefitsFound
  return (
    <ModalWindow wide interruptsFight title={heading}>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4 short:grid-cols-3 short:gap-3 narrow:grid-cols-1 narrow:gap-3">
        {choices.map((id, i) => {
          const { title, note, effect }: IUpgradeTexts = upgrades[id]
          const recipe = recipeOf(id, { taken, openCombos })
          return (
            <button
              key={id} type="button" onClick={() => onChoose(id)}
              className={`${CARD} ${lookOf(id, taken)}`}
            >
              <KeyHint hotkey={`Digit${i + 1}`} className="absolute top-3 right-3 bg-white" />
              {isCombo(id) && <span className={`${BADGE} bg-brand text-white`}>{texts.combo}</span>}
              {taken.includes(id) && <span className={`${BADGE} border-3 border-ink bg-owned text-ink short:border-2 short:px-1`}>{texts.alreadyTaken}</span>}
              <Sticker shapes={UPGRADE_STICKERS[id]} className={isCombo(id) || taken.includes(id) ? STICKER.marked : STICKER.usual} />
              <span className="contents narrow:flex narrow:flex-1 narrow:flex-col narrow:gap-1">
                <strong className="font-game text-xl leading-[1.15] font-normal text-balance short:text-[clamp(14px,2.1vw,16px)] short:leading-[1.15]">{effect}</strong>
                {/* A low screen has no room to say the name twice: the recipe has it too. */}
                <span className={`text-sm leading-[1.3] ${recipe ? 'short:hidden' : ''}`}>{title}</span>
                {note && <span className="text-sm leading-[1.3] short:hidden">{note}</span>}
              </span>
              {recipe && (
                <span className="-mx-2 mt-auto self-stretch pt-1 short:-mx-1.5 narrow:mt-0 narrow:mr-8 narrow:ml-0 narrow:w-55 narrow:self-center">
                  <ComboRecipe id={id} isTaken={taken.includes(id)} recipe={recipe} texts={texts} upgrades={upgrades} />
                </span>
              )}
            </button>
          )
        })}
      </div>
      {taken.length > 0 && <TakenCards label={texts.takenCards} taken={taken} upgrades={upgrades} />}
    </ModalWindow>
  )
}
