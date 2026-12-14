import User from '#models/user'
import { inject } from '@adonisjs/core'
import { signupValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import UserTransformer from '#transformers/user_transformer'
import AuthTokensService from '#services/auth_tokens_service'

@inject()
export default class NewAccountController {
  constructor(private tokens: AuthTokensService) {}

  async store({ request, response, serialize }: HttpContext) {
    const { fullName, email, password } = await request.validateUsing(signupValidator)

    const user = await User.create({ fullName, email, password })
    const tokens = await this.tokens.issue(user)

    response.status(201)
    return serialize({ user: UserTransformer.transform(user), ...tokens })
  }
}
