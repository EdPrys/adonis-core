import { inject } from '@adonisjs/core'
import Invitation from '#models/invitation'
import type { HttpContext } from '@adonisjs/core/http'
import InvitationService from '#services/invitation_service'
import InvitationTransformer from '#transformers/invitation_transformer'
import OrganizationTransformer from '#transformers/organization_transformer'
import { acceptInvitationValidator, invitationValidator } from '#validators/organization'

@inject()
export default class InvitationsController {
  constructor(private invitations: InvitationService) {}

  async index({ membership, serialize }: HttpContext) {
    const invitations = await Invitation.query()
      .where('organizationId', membership.organizationId)
      .orderBy('id')

    return serialize(InvitationTransformer.transform(invitations))
  }

  /** Until the notifications module exists, the inviter passes the token on themselves. */
  async store({ membership, request, response, serialize }: HttpContext) {
    const input = await request.validateUsing(invitationValidator)
    const { invitation, token } = await this.invitations.invite(membership, input)

    response.status(201)
    return serialize({ invitation: InvitationTransformer.transform(invitation), token })
  }

  async destroy({ membership, params, response }: HttpContext) {
    await this.invitations.revoke(membership, Number(params.id))
    return response.noContent()
  }

  async accept({ auth, request, serialize }: HttpContext) {
    const { token } = await request.validateUsing(acceptInvitationValidator)
    const membership = await this.invitations.accept(auth.getUserOrFail(), token)

    return serialize(OrganizationTransformer.transform(membership))
  }
}
