import type Membership from '#models/membership'
import { BaseTransformer } from '@adonisjs/core/transformers'

/** A member as seen inside the organization. Needs the "user" relation. */
export default class MembershipTransformer extends BaseTransformer<Membership> {
  toObject() {
    const { id, role, createdAt, user } = this.resource
    return {
      id,
      role,
      createdAt,
      user: { id: user.id, fullName: user.fullName, email: user.email },
    }
  }
}
