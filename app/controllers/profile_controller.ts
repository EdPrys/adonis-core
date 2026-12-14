import { inject } from '@adonisjs/core'
import UserService from '#services/user_service'
import type { HttpContext } from '@adonisjs/core/http'
import { updateUserValidator } from '#validators/user'
import UserTransformer from '#transformers/user_transformer'
import UserRepository from '#repositories/user_repository'

/** The current user's own account. */
@inject()
export default class ProfileController {
  constructor(
    private users: UserRepository,
    private userService: UserService
  ) {}

  async show({ auth, serialize }: HttpContext) {
    return serialize(UserTransformer.transform(auth.getUserOrFail()))
  }

  async update({ auth, request, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const input = await request.validateUsing(updateUserValidator, { meta: { userId: user.id } })

    return serialize(UserTransformer.transform(await this.users.update(user, input)))
  }

  async destroy({ auth, response }: HttpContext) {
    await this.userService.delete(auth.getUserOrFail())
    return response.noContent()
  }
}
