import limiter from '@adonisjs/limiter/services/main'
import type { HttpContext } from '@adonisjs/core/http'

const behindAppService = Boolean(process.env.WEBSITE_INSTANCE_ID)

function clientIp({ request }: HttpContext) {
  const forwarded = behindAppService ? request.header('x-client-ip') : undefined
  return forwarded?.trim() || request.ip()
}

function minutesMessage(seconds: number) {
  const minutes = Math.max(1, Math.ceil(seconds / 60))
  return minutes === 1 ? '1 minuto' : `${minutes} minutos`
}

export const hintUserThrottle = limiter.define('hint_user', (ctx) => {
  return limiter
    .allowRequests(5)
    .every('10 minutes')
    .usingKey(`user_${ctx.auth.user!.id}`)
    .limitExceeded((error) => {
      error.setMessage(
        `Você já pediu 5 dicas. Tente resolver mais um pouco e peça outra em ${minutesMessage(error.response.availableIn)}.`
      )
    })
})

export const hintIpThrottle = limiter.define('hint_ip', (ctx) => {
  return limiter
    .allowRequests(20)
    .every('10 minutes')
    .usingKey(`ip_${clientIp(ctx)}`)
    .limitExceeded((error) => {
      error.setMessage(
        `Muitas dicas pedidas desta rede. Tente de novo em ${minutesMessage(error.response.availableIn)}.`
      )
    })
})

export const signupThrottle = limiter.define('signup', (ctx) => {
  return limiter
    .allowRequests(5)
    .every('1 hour')
    .usingKey(`ip_${clientIp(ctx)}`)
    .limitExceeded((error) => {
      error.setMessage(
        `Muitas contas criadas a partir desta rede. Tente de novo em ${minutesMessage(error.response.availableIn)}.`
      )
    })
})
