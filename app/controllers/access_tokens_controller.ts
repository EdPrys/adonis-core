import User from '#models/user'
import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import UserTransformer from '#transformers/user_transformer'
import AuthTokensService from '#services/auth_tokens_service'
import { loginValidator, logoutValidator } from '#validators/user'

@inject()
export default class AccessTokensController {
  constructor(private tokens: AuthTokensService) {}

  async store({ request, serialize }: HttpContext) {
    const { email, password } = await request.validateUsing(loginValidator)

    const user = await User.verifyCredentials(email, password)
    const tokens = await this.tokens.issue(user)

    return serialize({ user: UserTransformer.transform(user), ...tokens })
  }

  async destroy({ auth, request }: HttpContext) {
    const { refreshToken } = await request.validateUsing(logoutValidator)
    await this.tokens.revoke(auth.getUserOrFail(), refreshToken)

    return { message: 'Logged out successfully' }
  }
}
