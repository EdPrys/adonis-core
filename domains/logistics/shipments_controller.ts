import {
  assignShipmentValidator,
  createShipmentValidator,
  deliverShipmentValidator,
  listShipmentsValidator,
} from '#domains/logistics/shipment_validator'
import { inject } from '@adonisjs/core'
import Shipment from '#domains/logistics/shipment'
import type { HttpContext } from '@adonisjs/core/http'
import ShipmentService from '#domains/logistics/shipment_service'
import ShipmentTransformer from '#domains/logistics/shipment_transformer'

@inject()
export default class ShipmentsController {
  constructor(private shipments: ShipmentService) {}

  async index({ membership, request, serialize }: HttpContext) {
    const { page = 1, perPage = 20, status } = await request.validateUsing(listShipmentsValidator)

    const shipments = await Shipment.query()
      .withScopes((scopes) => scopes.visibleTo(membership))
      .if(status, (query) => query.where('status', status!))
      .preload('driver')
      .orderBy('id', 'desc')
      .paginate(page, perPage)

    return serialize(ShipmentTransformer.paginate(shipments.all(), shipments.getMeta()))
  }

  async store(ctx: HttpContext) {
    const input = await ctx.request.validateUsing(createShipmentValidator)
    const shipment = await this.shipments.create(ctx.membership, input)

    ctx.response.status(201)
    return this.render(ctx, shipment)
  }

  async show(ctx: HttpContext) {
    return this.render(ctx, await this.find(ctx))
  }

  async assign(ctx: HttpContext) {
    const { driverId } = await ctx.request.validateUsing(assignShipmentValidator)
    const shipment = await this.find(ctx)
    return this.render(ctx, await this.shipments.assign(ctx.membership, shipment, driverId))
  }

  async start(ctx: HttpContext) {
    const shipment = await this.find(ctx)
    return this.render(ctx, await this.shipments.start(ctx.membership, shipment))
  }

  async deliver(ctx: HttpContext) {
    const { receivedBy } = await ctx.request.validateUsing(deliverShipmentValidator)
    const shipment = await this.find(ctx)
    return this.render(ctx, await this.shipments.deliver(ctx.membership, shipment, receivedBy))
  }

  private find({ membership, params }: HttpContext) {
    return Shipment.query()
      .withScopes((scopes) => scopes.visibleTo(membership))
      .where('id', params.id)
      .firstOrFail()
  }

  private async render({ membership, serialize }: HttpContext, shipment: Shipment) {
    await shipment.load('driver')
    return serialize({
      shipment: ShipmentTransformer.transform(shipment),
      actions: this.shipments.actions(membership, shipment),
    })
  }
}
