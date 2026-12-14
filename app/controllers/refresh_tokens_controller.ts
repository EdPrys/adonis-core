import { inject } from '@adonisjs/core'
import { refreshValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import UserTransformer from '#transformers/user_transformer'
import AuthTokensService from '#services/auth_tokens_service'

@inject()
export default class RefreshTokensController {
  constructor(private tokens: AuthTokensService) {}

  async store({ request, response, serialize }: HttpContext) {
    const { refreshToken } = await request.validateUsing(refreshValidator)

    const result = await this.tokens.refresh(refreshToken)
    if (!result) {
      return response.unauthorized({ errors: [{ message: 'Invalid or expired refresh token' }] })
    }

    return serialize({ user: UserTransformer.transform(result.user), ...result.tokens })
  }
}
