import ActivityLog from '#models/activity_log'
import type { HttpContext } from '@adonisjs/core/http'
import { activityListValidator } from '#validators/organization'
import ActivityLogTransformer from '#transformers/activity_log_transformer'

export default class ActivityLogsController {
  async index({ membership, request, serialize }: HttpContext) {
    const {
      page = 1,
      perPage = 20,
      ...filters
    } = await request.validateUsing(activityListValidator)

    const logs = await ActivityLog.query()
      .where('organizationId', membership.organizationId)
      .if(filters.subjectType, (query) => query.where('subjectType', filters.subjectType!))
      .if(filters.subjectId, (query) => query.where('subjectId', filters.subjectId!))
      .preload('actor')
      .orderBy('id', 'desc')
      .paginate(page, perPage)

    return serialize(ActivityLogTransformer.paginate(logs.all(), logs.getMeta()))
  }
}
