import type Phaser from 'phaser'
import type { TGameTexts } from '@/i18n/ru'
import type { Actor, TPhysicsZone } from './actors.ts'
import { PLATFORMS, THUMB_ROOM, WORLD } from './config.ts'
import type { IPlatform } from './rules.ts'
import { place } from './textures.ts'

type TFloor = Phaser.GameObjects.Zone & { body: Phaser.Physics.Arcade.StaticBody }
export interface ICard extends IPlatform { image: Phaser.GameObjects.Image, floor: TFloor }

export const drawMap = ({ add }: Phaser.Scene, { sections, footer }: TGameTexts, sectionColor = '#bcc7dc') => {
  const fontFamily = 'Arial, sans-serif'
  sections.forEach((title, i) => {
    const x = 800 + (i % 3) * 1600
    // In the gap between two rows of cards, otherwise they hide it.
    const y = 540 + Math.floor(i / 3) * 920
    add.text(x, y, title, { fontFamily, fontStyle: 'bold', fontSize: 170, color: sectionColor }).setOrigin(0.5)
  })
  const cardImages = PLATFORMS.map(({ x, y }, i) => place(add.image(x, y, `card:${i}`), `card:${i}`))
  add.rectangle(WORLD.width / 2, WORLD.ground + 150, WORLD.width + THUMB_ROOM.side * 2 + 20, 300, 0x3a3444).setStrokeStyle(6, 0x221c26)
  add.text(40, WORLD.ground + 14, footer, { fontFamily, fontSize: 17, color: '#a9a3b5' }).setResolution(2)
  return cardImages
}

export const addFloors = ({ add, physics }: Phaser.Scene, physicsZones: TPhysicsZone[], getTime: () => number) => {
  physics.world.setBounds(0, 0, WORLD.width, WORLD.ground, true, true, true, true)
  const floors = PLATFORMS.map(({ x, y, width }) => {
    const floor = add.zone(x + width / 2, y + 8, width, 16)
    return physics.add.existing(floor, true) as TFloor
  })
  physics.add.collider(physicsZones, floors, undefined, (zone, floor) => {
    const { body } = zone as TPhysicsZone
    const actor = (zone as TPhysicsZone).getData('actor') as Actor | undefined
    const floorTop = (floor as TPhysicsZone).body.top
    const wasAbove = body.prev.y + body.height <= floorTop + 6
    return body.velocity.y >= 0 && wasAbove && getTime() >= (actor?.dropUntil ?? 0)
  })
  return floors
}
