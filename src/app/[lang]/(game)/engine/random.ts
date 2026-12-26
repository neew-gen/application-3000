export const randomBetween = ([min, max]: number[]) => min + Math.random() * (max - min)
export const randomInteger = (min: number, max: number) => Math.floor(min + Math.random() * (max - min + 1))
export const randomElement = <Element>(list: Element[]) => list[Math.floor(Math.random() * list.length)]
export const shuffled = <Element>(list: Element[]) =>
  list
    .map(element => ({ element, order: Math.random() }))
    .toSorted((a, b) => a.order - b.order)
    .map(({ element }) => element)
