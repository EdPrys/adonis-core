import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import User, { type UserContacts, type UserSocialMedia } from '#models/user'

export interface CreateUserInput {
  name: string
  secondName?: string | null
  email: string
  password: string
  contacts?: UserContacts
  socialMedia?: UserSocialMedia
}

export type UpdateUserInput = Partial<Omit<CreateUserInput, 'password'>>

export interface FindUsersFilter {
  organizationId: number
  search?: string
  page: number
  perPage: number
}

/**
 * The only place with queries to the users table. No business rules here: they live in services.
 * Reads require an organization, so one company can never list the users of another by mistake.
 */
export default class UserRepository {
  find(id: number, organizationId: number): Promise<User | null> {
    return this.inOrganization(organizationId).where('id', id).first()
  }

  findMany({ organizationId, search, page, perPage }: FindUsersFilter) {
    const query = this.inOrganization(organizationId)
    if (search) {
      // % and _ are wildcards in LIKE: escape them so they are searched for literally
      const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`
      query.where((group) => {
        group
          .whereILike('name', pattern)
          .orWhereILike('secondName', pattern)
          .orWhereILike('email', pattern)
      })
    }
    return query.orderBy('id').paginate(page, perPage)
  }

  create(input: CreateUserInput, trx?: TransactionClientContract): Promise<User> {
    return User.create(
      { secondName: null, contacts: {}, socialMedia: {}, ...input },
      { client: trx }
    )
  }

  update(user: User, input: UpdateUserInput): Promise<User> {
    return user.merge(input).save()
  }

  async delete(user: User, trx?: TransactionClientContract): Promise<void> {
    if (trx) user.useTransaction(trx)
    await user.delete()
  }

  private inOrganization(organizationId: number) {
    return User.query().whereHas('memberships', (memberships) => {
      memberships.where('organizationId', organizationId)
    })
  }
}
