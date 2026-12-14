import ActivityLog, { type Changes } from '#models/activity_log'
import type { LucidModel, LucidRow } from '@adonisjs/lucid/types/model'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'

export interface ActivityEntry {
  organizationId: number
  actorId: number | null
  subjectType: string
  subjectId: number
  action: string
  changes?: Changes
}

export default class ActivityService {
  /** Takes a transaction, not an optional one: the change and its history are saved together or not at all. */
  async record(trx: TransactionClientContract, entry: ActivityEntry): Promise<void> {
    await ActivityLog.create(entry.changes ? entry : { ...entry, changes: {} }, { client: trx })
  }

  /** Unsaved changes of a model. Call before save(). Columns hidden from JSON (passwords) are left out. */
  diff(row: LucidRow): Changes {
    const model = row.constructor as LucidModel
    const changes: Changes = {}
    for (const [key, to] of Object.entries(row.$dirty)) {
      if (model.$getColumn(key)?.serializeAs === null) continue
      changes[key] = { from: row.$original[key] ?? null, to }
    }
    return changes
  }
}
