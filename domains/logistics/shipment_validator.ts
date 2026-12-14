import vine from '@vinejs/vine'
import { shipmentStatuses } from '#domains/logistics/shipment_workflow'

const address = () => vine.string().trim().minLength(3).maxLength(255)

export const createShipmentValidator = vine.create({
  pickupAddress: address(),
  deliveryAddress: address(),
})

export const listShipmentsValidator = vine.create({
  page: vine.number().withoutDecimals().min(1).max(10_000).optional(),
  perPage: vine.number().withoutDecimals().min(1).max(100).optional(),
  status: vine.enum(shipmentStatuses).optional(),
})

export const assignShipmentValidator = vine.create({
  driverId: vine.number().withoutDecimals().min(1).max(2_147_483_647),
})

export const deliverShipmentValidator = vine.create({
  receivedBy: vine.string().trim().minLength(2).maxLength(120),
})
