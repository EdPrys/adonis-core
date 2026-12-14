import { DateTime } from 'luxon'
import type User from '#models/user'
import { createHash, randomBytes } from 'node:crypto'
import { inject } from '@adonisjs/core'
import type { Role } from '#config/access'
import Invitation from '#models/invitation'
import Membership from '#models/membership'
import db from '@adonisjs/lucid/services/db'
import ActivityService from '#services/activity_service'
import { Exception } from '@adonisjs/core/exceptions'

export const INVITATION_TTL_DAYS = 7

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

@inject()
export default class InvitationService {
  constructor(private activity: ActivityService) {}

  /** The raw token is returned once. Inviting the same email again replaces the previous invitation. */
  async invite(
    actor: Membership,
    input: { email: string; role: Role }
  ): Promise<{ invitation: Invitation; token: string }> {
    if (!actor.canGrant(input.role)) {
      throw new Exception('This role is stronger than yours', {
        status: 403,
        code: 'E_ROLE_TOO_STRONG',
      })
    }

    const email = input.email.toLowerCase()
    const token = randomBytes(32).toString('base64url')

    const invitation = await db.transaction(async (trx) => {
      const member = await Membership.query({ client: trx })
        .where('organizationId', actor.organizationId)
        .whereHas('user', (user) => user.whereRaw('lower(email) = ?', [email]))
        .first()
      if (member) {
        throw new Exception('This user is already a member', {
          status: 409,
          code: 'E_ALREADY_MEMBER',
        })
      }

      const saved = await Invitation.updateOrCreate(
        { organizationId: actor.organizationId, email },
        {
          role: input.role,
          tokenHash: hashToken(token),
          invitedById: actor.userId,
          expiresAt: DateTime.now().plus({ days: INVITATION_TTL_DAYS }),
        },
        { client: trx }
      )
      await this.activity.record(trx, {
        organizationId: actor.organizationId,
        actorId: actor.userId,
        subjectType: 'invitation',
        subjectId: saved.id,
        action: 'sent',
        changes: { email: { from: null, to: email }, role: { from: null, to: input.role } },
      })
      return saved
    })

    return { invitation, token }
  }

  /** One answer for an unknown, expired, used or someone else's token, so it cannot be probed. */
  async accept(user: User, token: string): Promise<Membership> {
    return db.transaction(async (trx) => {
      const invitation = await Invitation.query({ client: trx })
        .where('tokenHash', hashToken(token))
        .forUpdate()
        .first()
      if (
        !invitation ||
        invitation.expiresAt < DateTime.now() ||
        invitation.email !== user.email.toLowerCase()
      ) {
        throw new Exception('Invalid or expired invitation', {
          status: 404,
          code: 'E_INVALID_INVITATION',
        })
      }

      const membership = await Membership.firstOrCreate(
        { organizationId: invitation.organizationId, userId: user.id },
        { role: invitation.role },
        { client: trx }
      )
      await invitation.delete()
      await this.activity.record(trx, {
        organizationId: invitation.organizationId,
        actorId: user.id,
        subjectType: 'membership',
        subjectId: membership.id,
        action: 'joined',
        changes: { role: { from: null, to: membership.role } },
      })
      await membership.load('organization')
      return membership
    })
  }

  async revoke(actor: Membership, invitationId: number): Promise<void> {
    await db.transaction(async (trx) => {
      const invitation = await Invitation.query({ client: trx })
        .where({ id: invitationId, organizationId: actor.organizationId })
        .forUpdate()
        .firstOrFail()
      await invitation.delete()
      await this.activity.record(trx, {
        organizationId: actor.organizationId,
        actorId: actor.userId,
        subjectType: 'invitation',
        subjectId: invitation.id,
        action: 'revoked',
        changes: { email: { from: invitation.email, to: null } },
      })
    })
  }
}
