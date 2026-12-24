import { test as base } from '@playwright/test'

export const test = base.extend({
  context: async ({ context }, use) => {
    await context.addInitScript(() => {
      window.AudioContext = class extends AudioContext {
        constructor() {
          super()
          void this.suspend()
        }
        resume() { return Promise.resolve() }
      }
    })
    await use(context)
  },
})
