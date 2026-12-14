import { inject } from '@adonisjs/core'
import Membership from '#models/membership'
import db from '@adonisjs/lucid/services/db'
import Shipment from '#domains/logistics/shipment'
import { Exception } from '@adonisjs/core/exceptions'
import WorkflowEngine from '#workflow/workflow_engine'
import ActivityService from '#services/activity_service'
import { shipmentWorkflow } from '#domains/logistics/shipment_workflow'

@inject()
export default class ShipmentService {
  constructor(
    private workflow: WorkflowEngine,
    private activity: ActivityService
  ) {}

  async create(
    actor: Membership,
    input: { pickupAddress: string; deliveryAddress: string }
  ): Promise<Shipment> {
    return db.transaction(async (trx) => {
      const shipment = await Shipment.create(
        {
          ...input,
          organizationId: actor.organizationId,
          status: shipmentWorkflow.initial,
          // Lucid leaves omitted columns undefined on a new model, and relations need null
          driverId: null,
          receivedBy: null,
        },
        { client: trx }
      )
      await this.activity.record(trx, {
        organizationId: actor.organizationId,
        actorId: actor.userId,
        subjectType: shipmentWorkflow.subject,
        subjectId: shipment.id,
        action: 'created',
      })
      return shipment
    })
  }

  async assign(actor: Membership, shipment: Shipment, driverId: number): Promise<Shipment> {
    const driver = await Membership.findBy({
      organizationId: actor.organizationId,
      userId: driverId,
    })
    if (!driver?.can('shipments.drive')) {
      throw new Exception('This user is not a driver of the organization', {
        status: 422,
        code: 'E_NOT_A_DRIVER',
      })
    }
    return this.workflow.apply(shipmentWorkflow, shipment, 'assign', actor, { driverId })
  }

  async start(actor: Membership, shipment: Shipment): Promise<Shipment> {
    return this.workflow.apply(shipmentWorkflow, shipment, 'start', actor)
  }

  async deliver(actor: Membership, shipment: Shipment, receivedBy: string): Promise<Shipment> {
    return this.workflow.apply(shipmentWorkflow, shipment, 'deliver', actor, { receivedBy })
  }

  /** What this member can do with the shipment now: the client draws its buttons from it. */
  actions(actor: Membership, shipment: Shipment) {
    return this.workflow.available(shipmentWorkflow, shipment, actor)
  }
}
