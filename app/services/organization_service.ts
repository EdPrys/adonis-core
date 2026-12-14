import type User from '#models/user'
import { inject } from '@adonisjs/core'
import type { Role } from '#config/access'
import Membership from '#models/membership'
import Organization from '#models/organization'
import db from '@adonisjs/lucid/services/db'
import ActivityService from '#services/activity_service'
import { Exception } from '@adonisjs/core/exceptions'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'

@inject()
export default class OrganizationService {
  constructor(private activity: ActivityService) {}

  /** The creator becomes the owner. */
  async create(user: User, name: string): Promise<Membership> {
    return db.transaction(async (trx) => {
      const organization = await Organization.create({ name }, { client: trx })
      const membership = await Membership.create(
        { organizationId: organization.id, userId: user.id, role: 'owner' },
        { client: trx }
      )
      await this.activity.record(trx, {
        organizationId: organization.id,
        actorId: user.id,
        subjectType: 'organization',
        subjectId: organization.id,
        action: 'created',
      })
      membership.$setRelated('organization', organization)
      return membership
    })
  }

  async rename(actor: Membership, name: string): Promise<Organization> {
    return db.transaction(async (trx) => {
      const organization = await this.lock(trx, actor.organizationId)
      organization.name = name
      const changes = this.activity.diff(organization)
      if (Object.keys(changes).length === 0) return organization

      await organization.save()
      await this.activity.record(trx, {
        organizationId: organization.id,
        actorId: actor.userId,
        subjectType: 'organization',
        subjectId: organization.id,
        action: 'updated',
        changes,
      })
      return organization
    })
  }

  async changeRole(actor: Membership, membershipId: number, role: Role): Promise<Membership> {
    return db.transaction(async (trx) => {
      const target = await this.findManageable(trx, actor, membershipId)
      if (!actor.canGrant(role)) throw this.tooStrong()
      if (target.role === 'owner' && role !== 'owner') await this.ensureAnotherOwner(trx, target)

      target.role = role
      const changes = this.activity.diff(target)
      if (Object.keys(changes).length > 0) {
        await target.save()
        await this.activity.record(trx, {
          organizationId: actor.organizationId,
          actorId: actor.userId,
          subjectType: 'membership',
          subjectId: target.id,
          action: 'role_changed',
          changes,
        })
      }
      await target.load('user')
      return target
    })
  }

  async removeMember(actor: Membership, membershipId: number): Promise<void> {
    await db.transaction(async (trx) => {
      const target = await this.findManageable(trx, actor, membershipId)
      if (target.role === 'owner') await this.ensureAnotherOwner(trx, target)

      await target.delete()
      await this.activity.record(trx, {
        organizationId: actor.organizationId,
        actorId: actor.userId,
        subjectType: 'membership',
        subjectId: target.id,
        action: 'removed',
        changes: { userId: { from: target.userId, to: null } },
      })
    })
  }

  /**
   * The organization row is the lock for all member changes: two owners demoting each other
   * at the same moment run one after another, so one owner always stays.
   */
  private lock(trx: TransactionClientContract, organizationId: number): Promise<Organization> {
    return Organization.query({ client: trx }).where('id', organizationId).forUpdate().firstOrFail()
  }

  private async findManageable(trx: TransactionClientContract, actor: Membership, id: number) {
    await this.lock(trx, actor.organizationId)
    const target = await Membership.query({ client: trx })
      .where({ id, organizationId: actor.organizationId })
      .firstOrFail()
    if (!actor.canGrant(target.role)) throw this.tooStrong()
    return target
  }

  private async ensureAnotherOwner(trx: TransactionClientContract, target: Membership) {
    const another = await Membership.query({ client: trx })
      .where({ organizationId: target.organizationId, role: 'owner' })
      .whereNot('id', target.id)
      .first()
    if (!another) {
      throw new Exception('The organization must have at least one owner', {
        status: 409,
        code: 'E_LAST_OWNER',
      })
    }
  }

  private tooStrong() {
    return new Exception('This role is stronger than yours', {
      status: 403,
      code: 'E_ROLE_TOO_STRONG',
    })
  }
}
