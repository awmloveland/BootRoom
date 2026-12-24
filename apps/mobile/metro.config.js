// The app imports the website's rules straight from ../../lib, so the two
// cannot disagree. Metro has to watch the repo root, and packages those files
// import are resolved from the app's own node_modules.
const { getDefaultConfig } = require('expo/metro-config')
const path = require('path')

const appRoot = __dirname
const repoRoot = path.resolve(appRoot, '../..')
const config = getDefaultConfig(appRoot)

config.watchFolders = ['lib', 'components'].map((dir) => path.join(repoRoot, dir))

// The guides' text is shared with the website; only their building blocks are native.
const NATIVE = {
  '@/components/guides/ui': 'guides/ui',
  '@/components/guides/CopyMessage': 'guides/CopyMessage',
  '@/components/guides/TeamDraft': 'guides/TeamDraft',
  'next/link': 'guides/Link',
}
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (NATIVE[moduleName]) {
    return context.resolveRequest(context, path.join(appRoot, NATIVE[moduleName]), platform)
  }
  if (moduleName.startsWith('@/')) {
    return context.resolveRequest(context, path.join(repoRoot, moduleName.slice(2)), platform)
  }
  if (moduleName.startsWith('~/')) {
    return context.resolveRequest(context, path.join(appRoot, moduleName.slice(2)), platform)
  }
  const fromShared = config.watchFolders.some((dir) => context.originModulePath.startsWith(dir + path.sep))
  const origin = fromShared && !moduleName.startsWith('.') ? path.join(appRoot, 'package.json') : context.originModulePath
  return context.resolveRequest({ ...context, originModulePath: origin }, moduleName, platform)
}

module.exports = config
