import { fileURLToPath } from 'node:url'
import { readdir, stat } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'

const BASE_URL = new URL(join(dirname(fileURLToPath(import.meta.url)), '..'), import.meta.url)
const MODULES_URL = new URL('modules/', BASE_URL)

class ModuleManager {
  async #getModulePaths() {
    try {
      const modules = await readdir(MODULES_URL, { withFileTypes: true })
      return modules.filter((module) => module.isDirectory()).map((module) => module.name)
    } catch (error) {
      if (error.code === 'ENOENT') {
        return []
      }
      throw error
    }
  }

  async getModuleRoutes() {
    const modulePaths = await this.#getModulePaths()
    const routeImports = []

    for (const modulePath of modulePaths) {
      const routePath = new URL(`modules/${modulePath}/routes.ts`, BASE_URL)
      try {
        await stat(routePath)
        routeImports.push(() => import(routePath.href))
      } catch (error) {
        if (error.code !== 'ENOENT') {
          throw error
        }
      }
    }

    return routeImports
  }

  async getModuleMigrationPaths() {
    const modulePaths = await this.#getModulePaths()
    const migrationPaths = []

    for (const modulePath of modulePaths) {
      const migrationPath = new URL(`modules/${modulePath}/database/migrations/`, BASE_URL)
      try {
        await stat(migrationPath)
        migrationPaths.push(fileURLToPath(migrationPath))
      } catch (error) {
        if (error.code !== 'ENOENT') {
          throw error
        }
      }
    }

    return migrationPaths
  }

  async getModuleProviderPaths() {
    const modulePaths = await this.#getModulePaths()
    const providerPaths = []

    for (const modulePath of modulePaths) {
      const providerPath = new URL(`modules/${modulePath}/providers/${modulePath}_provider.ts`, BASE_URL)
      try {
        await stat(providerPath)
        providerPaths.push(providerPath.href)
      } catch (error) {
        if (error.code !== 'ENOENT') {
          throw error
        }
      }
    }

    return providerPaths
  }
}

export default new ModuleManager()
