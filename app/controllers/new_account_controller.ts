import { inject } from '@adonisjs/core'
import { signupValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import UserTransformer from '#transformers/user_transformer'
import UserRepository from '#repositories/user_repository'
import AuthTokensService from '#services/auth_tokens_service'

@inject()
export default class NewAccountController {
  constructor(
    private users: UserRepository,
    private tokens: AuthTokensService
  ) {}

  async store({ request, response, serialize }: HttpContext) {
    const { passwordConfirmation, ...input } = await request.validateUsing(signupValidator)

    const user = await this.users.create(input)
    const tokens = await this.tokens.issue(user)

    response.status(201)
    return serialize({ user: UserTransformer.transform(user), ...tokens })
  }
}
