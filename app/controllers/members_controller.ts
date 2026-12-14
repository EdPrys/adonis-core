import { inject } from '@adonisjs/core'
import Membership from '#models/membership'
import type { HttpContext } from '@adonisjs/core/http'
import { memberRoleValidator } from '#validators/organization'
import OrganizationService from '#services/organization_service'
import MembershipTransformer from '#transformers/membership_transformer'

@inject()
export default class MembersController {
  constructor(private organizations: OrganizationService) {}

  async index({ membership, serialize }: HttpContext) {
    const members = await Membership.query()
      .where('organizationId', membership.organizationId)
      .preload('user')
      .orderBy('id')

    return serialize(MembershipTransformer.transform(members))
  }

  async update({ membership, params, request, serialize }: HttpContext) {
    const { role } = await request.validateUsing(memberRoleValidator)
    const member = await this.organizations.changeRole(membership, Number(params.id), role)

    return serialize(MembershipTransformer.transform(member))
  }

  async destroy({ membership, params, response }: HttpContext) {
    await this.organizations.removeMember(membership, Number(params.id))
    return response.noContent()
  }
}
