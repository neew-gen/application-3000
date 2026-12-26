const CONTROLS = 'button:not(:disabled), a[href], input'
const DIRECTIONS: Record<string, [x: number, y: number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1],
}
const KEYS_WHILE_TYPING = ['ArrowUp', 'ArrowDown']

const isForField = (target: EventTarget | null, code: string) =>
  target instanceof HTMLInputElement && !KEYS_WHILE_TYPING.includes(code)

const isVisible = (element: Element) => element.checkVisibility()

const openList = () => document.querySelector(':popover-open')

/** The open list, else the window on top, else the page of the menu. Nothing during the fight. */
const currentScreen = () =>
  openList() ?? [...document.querySelectorAll('[role=dialog]')].filter(isVisible).at(-1) ?? [...document.querySelectorAll('main')].find(isVisible)

const controlsOf = (screen: Element) => [...screen.querySelectorAll<HTMLElement>(CONTROLS)].filter(isVisible)

/** Only what lies entirely past the edge counts: a button above may have its middle a little to the right. */
const closestInDirection = (controls: HTMLElement[], from: HTMLElement, [directionX, directionY]: [number, number]) => {
  const start = from.getBoundingClientRect()
  const [closest] = controls
    .map(control => {
      const box = control.getBoundingClientRect()
      const shiftX = box.x + box.width / 2 - start.x - start.width / 2
      const shiftY = box.y + box.height / 2 - start.y - start.height / 2
      const ahead = shiftX * directionX + shiftY * directionY
      const aside = Math.abs(shiftX * directionY) + Math.abs(shiftY * directionX)
      const halves = directionX ? (box.width + start.width) / 2 : (box.height + start.height) / 2
      return { control, gap: ahead - halves, distance: ahead + aside * 2 }
    })
    .filter(({ gap }) => gap > -5)
    .sort((a, b) => a.distance - b.distance)
  return closest?.control
}

export const listenToMenuKeys = (signal: AbortSignal) => {
  let lastInMenu: HTMLElement | undefined

  const move = (screen: Element, direction: [number, number]) => {
    const controls = controlsOf(screen)
    const focused = controls.find(control => control === document.activeElement)
    const remembered = controls.find(control => control === lastInMenu)
    const main = controls.find(({ dataset }) => dataset.hotkey === 'Enter')
    const next = focused ? closestInDirection(controls, focused, direction) : remembered ?? main ?? controls[0]
    next?.focus()
    return !!next
  }

  const press = (screen: Element, code: string) => {
    // Enter presses the chosen button without any help.
    if (code === 'Enter' && controlsOf(screen).some(control => control === document.activeElement)) return false
    const control = controlsOf(screen).find(({ dataset }) => dataset.hotkey === code)
    control?.click()
    return !!control
  }

  window.addEventListener('keydown', event => {
    const { code, target } = event
    const screen = currentScreen()
    if (!screen || event.defaultPrevented || (event.repeat && !openList()) || event.ctrlKey || event.metaKey || event.altKey) return
    if (isForField(target, code)) return
    const isDone = code in DIRECTIONS ? move(screen, DIRECTIONS[code]) : press(screen, code)
    if (isDone) event.preventDefault()
  }, { signal })

  // The player is still jumping when the window appears: the space must not press anything there.
  for (const type of ['keydown', 'keyup'] as const) {
    window.addEventListener(type, event => {
      if (event.code === 'Space' && currentScreen()?.hasAttribute('data-interrupts-fight')) event.preventDefault()
    }, { signal })
  }

  // After a window is closed the arrows go on from the button that opened it.
  window.addEventListener('focusin', ({ target }) => {
    if (target instanceof HTMLElement && target.closest('main') && !target.closest('[role=dialog]')) lastInMenu = target
  }, { signal })
}
