import { STICKER_BOX, stickerSvg, type IShape } from '../engine/stickers/shapes'

interface IProps { shapes: IShape[], className: string }

const { x, y, width, height } = STICKER_BOX

export function Sticker({ shapes, className }: IProps) {
  return (
    <svg
      aria-hidden viewBox={`${x} ${y} ${width} ${height}`} className={`shrink-0 ${className}`}
      dangerouslySetInnerHTML={{ __html: stickerSvg(shapes) }}
    />
  )
}
