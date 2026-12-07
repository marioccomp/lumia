import { hostname } from 'node:os'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export const instanceName = (process.env.WEBSITE_INSTANCE_ID ?? hostname()).slice(0, 8)

export default class InstanceHeaderMiddleware {
  async handle({ response }: HttpContext, next: NextFn) {
    response.header('X-Instance', instanceName)
    return next()
  }
}
