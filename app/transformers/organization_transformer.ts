import type Membership from '#models/membership'
import { BaseTransformer } from '@adonisjs/core/transformers'

/** An organization as seen by one of its members. Needs the "organization" relation. */
export default class OrganizationTransformer extends BaseTransformer<Membership> {
  toObject() {
    const { role, organization } = this.resource
    return {
      id: organization.id,
      name: organization.name,
      createdAt: organization.createdAt,
      myRole: role,
    }
  }
}
