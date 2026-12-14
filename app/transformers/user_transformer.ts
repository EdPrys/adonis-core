import type User from '#models/user'
import { BaseTransformer } from '@adonisjs/core/transformers'

export default class UserTransformer extends BaseTransformer<User> {
  toObject() {
    return this.pick(this.resource, [
      'id',
      'name',
      'secondName',
      'email',
      'contacts',
      'socialMedia',
      'createdAt',
      'updatedAt',
      'initials',
    ])
  }
}
