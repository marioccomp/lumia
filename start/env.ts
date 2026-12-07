/*
|--------------------------------------------------------------------------
| Environment variables service
|--------------------------------------------------------------------------
|
| The `Env.create` method creates an instance of the Env service. The
| service validates the environment variables and also cast values
| to JavaScript data types.
|
*/

import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  // Node
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.string(),

  // App
  APP_KEY: Env.schema.secret(),
  APP_URL: Env.schema.string({ format: 'url', tld: false }),
  MONITORING_SECRET: Env.schema.string.optional(),

  DB_CONNECTION: Env.schema.enum.optional(['sqlite', 'pg'] as const),
  DB_HOST: Env.schema.string.optional({ format: 'host' }),
  DB_PORT: Env.schema.number.optional(),
  DB_USER: Env.schema.string.optional(),
  DB_PASSWORD: Env.schema.string.optional(),
  DB_DATABASE: Env.schema.string.optional(),
  DB_SSL: Env.schema.boolean.optional(),

  // Session
  SESSION_DRIVER: Env.schema.enum(['cookie', 'memory', 'database'] as const),

  /*
  |----------------------------------------------------------
  | Variables for configuring the mail package
  |----------------------------------------------------------
  */
  MAIL_MAILER: Env.schema.enum(['resend'] as const),
  MAIL_FROM_NAME: Env.schema.string(),
  MAIL_FROM_ADDRESS: Env.schema.string(),
  RESEND_API_KEY: Env.schema.string(),

  // Storage
  STORAGE_DRIVER: Env.schema.enum(['local', 'azure'] as const),
  AZURE_STORAGE_CONNECTION_STRING: Env.schema.string.optional(),
  AZURE_STORAGE_CONTAINER: Env.schema.string.optional(),

  // CACHE
  CACHE_STORE: Env.schema.enum(['default', 'memoryOnly', 'database'] as const),
  REDIS_PORT: Env.schema.number.optional(),
  REDIS_HOST: Env.schema.string.optional(),
  REDIS_PASSWORD: Env.schema.string.optional(),

  LIMITER_STORE: Env.schema.enum(['database', 'memory'] as const),

  AZURE_OPENAI_ENDPOINT: Env.schema.string.optional({ format: 'url', tld: false }),
  AZURE_OPENAI_API_KEY: Env.schema.string.optional(),
  AZURE_OPENAI_DEPLOYMENT: Env.schema.string.optional(),
})
