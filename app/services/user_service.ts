import type User from '#models/user'
import { inject } from '@adonisjs/core'
import Membership from '#models/membership'
import Organization from '#models/organization'
import db from '@adonisjs/lucid/services/db'
import { Exception } from '@adonisjs/core/exceptions'
import UserRepository from '#repositories/user_repository'

@inject()
export default class UserService {
  constructor(private users: UserRepository) {}

  /** Memberships and tokens go together with the user, so an organization must not lose its last owner here. */
  async delete(user: User): Promise<void> {
    await db.transaction(async (trx) => {
      const owned = await Membership.query({ client: trx }).where({
        userId: user.id,
        role: 'owner',
      })
      const organizationIds = owned.map((membership) => membership.organizationId)

      // The same lock as in OrganizationService; the fixed order prevents deadlocks.
      await Organization.query({ client: trx })
        .whereIn('id', organizationIds)
        .orderBy('id')
        .forUpdate()

      const otherOwners = await Membership.query({ client: trx })
        .whereIn('organizationId', organizationIds)
        .where('role', 'owner')
        .whereNot('userId', user.id)
      const covered = new Set(otherOwners.map((membership) => membership.organizationId))

      if (organizationIds.some((id) => !covered.has(id))) {
        throw new Exception('Hand over your organizations to another owner first', {
          status: 409,
          code: 'E_LAST_OWNER',
        })
      }
      await this.users.delete(user, trx)
    })
  }
}
