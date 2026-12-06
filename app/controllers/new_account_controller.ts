import User from '#models/user'
import { signupValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import mail from '@adonisjs/mail/services/main'
import { renderEmail } from '../../config/mail.ts'
import generateUsername from '#services/users/generate_username'
import env from '#start/env'

/**
 * NewAccountController handles user registration.
 * It provides methods for displaying the signup page and creating
 * new user accounts.
 */
export default class NewAccountController {
  /**
   * Display the signup page
   */
  async create({ view }: HttpContext) {
    return view.render('pages/auth/signup')
  }

  /**
   * Create a new user account and authenticate the user
   */
  async store({ request, response, auth }: HttpContext) {
    const payload = await request.validateUsing(signupValidator)
    const user = await User.create({
      ...payload,
      username: await generateUsername(payload.email),
    })

    const html = await renderEmail('emails/welcome_email', {
      user,
      siteUrl: `${env.get('APP_URL')}/`,
    })
    await mail.send((message) => {
      message.to(user.email).subject('Que bom ter você no Lumia').html(html)
    })

    await auth.use('web').login(user)
    response.redirect().toRoute('home')
  }
}
