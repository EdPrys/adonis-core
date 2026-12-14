import { defineWorkflow } from '#workflow/define_workflow'

export const shipmentStatuses = ['draft', 'assigned', 'in_transit', 'delivered'] as const
export type ShipmentStatus = (typeof shipmentStatuses)[number]

export const shipmentWorkflow = defineWorkflow({
  subject: 'shipment',
  states: shipmentStatuses,
  initial: 'draft',
  transitions: {
    assign: {
      from: 'draft',
      to: 'assigned',
      permission: 'shipments.assign',
      requires: ['driverId'],
    },
    start: { from: 'assigned', to: 'in_transit', permission: 'shipments.drive' },
    deliver: {
      from: 'in_transit',
      to: 'delivered',
      permission: 'shipments.drive',
      requires: ['receivedBy'],
    },
  },
})
