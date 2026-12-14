import type ActivityLog from '#models/activity_log'
import { BaseTransformer } from '@adonisjs/core/transformers'

/** Needs the "actor" relation. */
export default class ActivityLogTransformer extends BaseTransformer<ActivityLog> {
  toObject() {
    const { actor } = this.resource
    return {
      ...this.pick(this.resource, [
        'id',
        'action',
        'subjectType',
        'subjectId',
        'changes',
        'createdAt',
      ]),
      actor: actor ? { id: actor.id, fullName: actor.fullName, email: actor.email } : null,
    }
  }
}
