import type Shipment from '#domains/logistics/shipment'
import { BaseTransformer } from '@adonisjs/core/transformers'

/** Needs the "driver" relation. */
export default class ShipmentTransformer extends BaseTransformer<Shipment> {
  toObject() {
    const { driver } = this.resource
    return {
      ...this.pick(this.resource, [
        'id',
        'status',
        'pickupAddress',
        'deliveryAddress',
        'receivedBy',
        'createdAt',
        'updatedAt',
      ]),
      driver: driver ? { id: driver.id, fullName: driver.fullName } : null,
    }
  }
}
