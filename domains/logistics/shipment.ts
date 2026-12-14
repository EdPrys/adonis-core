import User from '#models/user'
import type Membership from '#models/membership'
import { ShipmentSchema } from '#database/schema'
import { belongsTo, scope } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import type { ShipmentStatus } from '#domains/logistics/shipment_workflow'

export default class Shipment extends ShipmentSchema {
  declare status: ShipmentStatus

  @belongsTo(() => User, { foreignKey: 'driverId' })
  declare driver: BelongsTo<typeof User>

  /**
   * Start every query with this scope: it keeps companies apart and shows a driver only their own shipments.
   */
  static visibleTo = scope((query, membership: Membership) => {
    query.where('organizationId', membership.organizationId)
    if (!membership.can('shipments.read_all')) query.where('driverId', membership.userId)
  })
}
