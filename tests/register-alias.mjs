import { registerHooks } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('#shared/')) {
      const target = resolve(rootDir, 'shared', specifier.slice('#shared/'.length))
      const withExt = target.endsWith('.ts') ? target : `${target}.ts`
      if (existsSync(withExt)) {
        return { url: pathToFileURL(withExt).href, shortCircuit: true }
      }
    }

    if ((specifier.startsWith('./') || specifier.startsWith('../')) && !specifier.endsWith('.ts') && !specifier.endsWith('.js') && !specifier.endsWith('.mjs') && context.parentURL?.startsWith('file:')) {
      const parentDir = dirname(fileURLToPath(context.parentURL))
      const withExt = resolve(parentDir, `${specifier}.ts`)
      if (existsSync(withExt)) {
        return { url: pathToFileURL(withExt).href, shortCircuit: true }
      }
    }

    return nextResolve(specifier, context)
  }
})
