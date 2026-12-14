import { inject } from '@adonisjs/core'
import Membership from '#models/membership'
import type { HttpContext } from '@adonisjs/core/http'
import OrganizationService from '#services/organization_service'
import { organizationValidator } from '#validators/organization'
import OrganizationTransformer from '#transformers/organization_transformer'

@inject()
export default class OrganizationsController {
  constructor(private organizations: OrganizationService) {}

  async index({ auth, serialize }: HttpContext) {
    const memberships = await Membership.query()
      .where('userId', auth.getUserOrFail().id)
      .preload('organization')
      .orderBy('id')

    return serialize(OrganizationTransformer.transform(memberships))
  }

  async store({ auth, request, response, serialize }: HttpContext) {
    const { name } = await request.validateUsing(organizationValidator)
    const membership = await this.organizations.create(auth.getUserOrFail(), name)

    response.status(201)
    return serialize(OrganizationTransformer.transform(membership))
  }

  async show({ membership, serialize }: HttpContext) {
    return serialize(OrganizationTransformer.transform(membership))
  }

  async update({ membership, request, serialize }: HttpContext) {
    const { name } = await request.validateUsing(organizationValidator)
    membership.$setRelated('organization', await this.organizations.rename(membership, name))

    return serialize(OrganizationTransformer.transform(membership))
  }
}
