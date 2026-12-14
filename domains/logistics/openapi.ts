import {
  assignShipmentValidator,
  createShipmentValidator,
  deliverShipmentValidator,
  listShipmentsValidator,
} from '#domains/logistics/shipment_validator'
import {
  arrayOf,
  data,
  dateTime,
  integer,
  nullable,
  object,
  page,
  ref,
  string,
  transformed,
  type ApiDocs,
} from '#openapi/define'
import type ShipmentTransformer from '#domains/logistics/shipment_transformer'
import { shipmentStatuses, shipmentWorkflow } from '#domains/logistics/shipment_workflow'

const tag = 'Shipments'
const response = data(ref('ShipmentWithActions'))
const wrongStatus = 'The shipment is in a status that does not allow this'

export const logisticsDocs: ApiDocs = {
  schemas: {
    Shipment: transformed<ShipmentTransformer>({
      id: integer,
      status: { type: 'string', enum: shipmentStatuses },
      pickupAddress: string,
      deliveryAddress: string,
      receivedBy: nullable(string),
      createdAt: dateTime,
      updatedAt: nullable(dateTime),
      driver: nullable(object({ id: integer, fullName: string })),
    }),
    ShipmentWithActions: object({
      shipment: ref('Shipment'),
      actions: {
        ...arrayOf({ type: 'string', enum: Object.keys(shipmentWorkflow.transitions) }),
        description: 'What you can do with the shipment now: draw the buttons from this list',
      },
    }),
  },

  operations: {
    'shipments.shipments.index': {
      tag,
      summary: 'List shipments, the newest first',
      description: 'A driver sees only their own shipments.',
      query: listShipmentsValidator,
      response: page(ref('Shipment')),
    },
    'shipments.shipments.store': {
      tag,
      summary: 'Create a shipment',
      body: createShipmentValidator,
      status: 201,
      response,
    },
    'shipments.shipments.show': { tag, summary: 'Get a shipment', response },
    'shipments.shipments.assign': {
      tag,
      summary: 'Assign a driver: draft → assigned',
      description: 'Also needs the permission `shipments.assign`.',
      body: assignShipmentValidator,
      response,
      errors: { 409: wrongStatus, 422: 'The user is not a driver of the organization' },
    },
    'shipments.shipments.start': {
      tag,
      summary: 'Start the trip: assigned → in_transit',
      description: 'Also needs the permission `shipments.drive`.',
      response,
      errors: { 409: wrongStatus },
    },
    'shipments.shipments.deliver': {
      tag,
      summary: 'Finish the delivery: in_transit → delivered',
      description: 'Also needs the permission `shipments.drive`.',
      body: deliverShipmentValidator,
      response,
      errors: { 409: wrongStatus },
    },
  },
}
