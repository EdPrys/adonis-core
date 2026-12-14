import { inject } from '@adonisjs/core'
import { listUsersValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import UserTransformer from '#transformers/user_transformer'
import UserRepository from '#repositories/user_repository'

/** Users of one organization, read only. */
@inject()
export default class UsersController {
  constructor(private users: UserRepository) {}

  async index({ membership, request, serialize }: HttpContext) {
    const { page = 1, perPage = 20, search } = await request.validateUsing(listUsersValidator)
    const users = await this.users.findMany({
      organizationId: membership.organizationId,
      search,
      page,
      perPage,
    })

    return serialize(UserTransformer.paginate(users.all(), users.getMeta()))
  }

  async show({ membership, params, serialize }: HttpContext) {
    const user = await this.users.find(Number(params.id), membership.organizationId)
    if (!user) throw new Exception('User not found', { status: 404, code: 'E_USER_NOT_FOUND' })

    return serialize(UserTransformer.transform(user))
  }
}
