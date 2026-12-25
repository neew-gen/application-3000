/** A thick sticker that goes down under the finger. */
const STICKER = 'inline-block rounded-2xl border-5 border-ink font-game transition-[translate,box-shadow] duration-100 '
  + 'shadow-[0_6px_0_var(--color-ink)] hover:-translate-y-0.5 hover:shadow-[0_8px_0_var(--color-ink)] '
  + 'active:translate-y-1.5 active:shadow-none disabled:cursor-wait disabled:bg-waiting'

export const BUTTON_LOOKS = {
  play: `${STICKER} bg-brand px-10 py-5 text-3xl text-white`,
  main: `${STICKER} bg-brand px-6 py-3 text-lg text-white short:px-5 short:py-2 short:text-base`,
  tab: `${STICKER} bg-white px-4 py-2 text-base text-ink aria-pressed:bg-menu short:px-3 short:py-1.5 short:text-sm`,
  quiet: `${STICKER} bg-white px-6 py-3 text-lg text-ink short:px-5 short:py-2 short:text-base`,
}
