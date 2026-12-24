import { test as base } from '@playwright/test'

/** Tests make no noise: whoever runs them is busy with something else. The sound code still runs, only its output is asleep. */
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
