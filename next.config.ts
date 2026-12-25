import type { NextConfig } from 'next'

/** Built into plain files for GitHub Pages. */
const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  reactCompiler: true,
  typedRoutes: true,
  devIndicators: false,
  // Without both Next writes its own AGENTS.md into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
}
export default config
