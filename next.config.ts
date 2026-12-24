import type { NextConfig } from 'next'
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js'

/** Built into plain files for GitHub Pages. The development server also has *.dev.ts addresses, which need a real server. */
const config = (phase: string): NextConfig => ({
  ...(phase === PHASE_DEVELOPMENT_SERVER ? { pageExtensions: ['dev.ts', 'ts', 'tsx'] } : { output: 'export', pageExtensions: ['ts', 'tsx'] }),
  trailingSlash: true,
  reactCompiler: true,
  typedRoutes: true,
  devIndicators: false,
  // Without both Next writes its own AGENTS.md into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
})
export default config
