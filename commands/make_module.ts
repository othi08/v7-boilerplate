import { BaseCommand, args } from '@adonisjs/core/ace'
import { stubs } from '@adonisjs/core/helpers'
import { string } from '@poppinss/utils/build/src/string'

export default class MakeModule extends BaseCommand {
  static commandName = 'make:module'
  static description = 'Create a new module'

  @args.string({ description: 'Name of the module' })
  name: string

  async run() {
    const moduleName = string.pluralize(this.name)
    const modulePath = `app/modules/${moduleName}`

    this.logger.info(`Creating module ${moduleName}`)

    const stub = await stubs.get('make:module/routes.stub', {
      moduleName: moduleName,
    })

    await stubs.create(this.app, stub, {
      destination: `${modulePath}/routes.ts`,
      source: 'make:module/routes.stub',
      abs: true,
    })

    await this.app.exec('make:controller', ['-m', moduleName, moduleName])
    await this.app.exec('make:model', ['-m', moduleName, moduleName])
    await this.app.exec('make:validator', ['-m', moduleName, moduleName])

    await this.generator
      .add('make:module/service', {
        name: `${moduleName}_service`,
        moduleName: moduleName,
        template: `export default class ${string.pascalCase(moduleName)}Service {}`,
      })
      .destination(`${modulePath}/services/${moduleName}_service.ts`)
      .run()

    await this.generator
      .add('make:module/provider', {
        name: `${moduleName}_provider`,
        moduleName: moduleName,
        template: `import { ApplicationService } from '@adonisjs/core/types'

export default class ${string.pascalCase(moduleName)}Provider {
  constructor(protected app: ApplicationService) {}

  register() {
    // Register your module services
  }

  boot() {
    // Boot your module
  }
}
`,
      })
      .destination(`${modulePath}/providers/${moduleName}_provider.ts`)
      .run()

    await this.generator
      .add('make:module/listener', {
        name: `${moduleName}_listener`,
        moduleName: moduleName,
        template: `export default class ${string.pascalCase(moduleName)}Listener {}`,
      })
      .destination(`${modulePath}/listeners/${moduleName}_listener.ts`)
      .run()

    await this.generator
      .add('make:module/migration', {
        name: `${moduleName}_migration`,
        moduleName: moduleName,
        template: `import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = '${moduleName}'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.timestamps()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
`,
      })
      .destination(
        `${modulePath}/database/migrations/${Date.now()}_create_${moduleName}_table.ts`
      )
      .run()
  }
}
