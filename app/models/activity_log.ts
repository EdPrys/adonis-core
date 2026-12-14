import User from '#models/user'
import { belongsTo } from '@adonisjs/lucid/orm'
import { ActivityLogSchema } from '#database/schema'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

export type Changes = Record<string, { from: unknown; to: unknown }>

export default class ActivityLog extends ActivityLogSchema {
  declare changes: Changes

  @belongsTo(() => User, { foreignKey: 'actorId' })
  declare actor: BelongsTo<typeof User>
}
