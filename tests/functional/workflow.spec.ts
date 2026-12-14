import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import app from '@adonisjs/core/services/app'
import ActivityLog from '#models/activity_log'
import Organization from '#models/organization'
import { BaseModel, column } from '@adonisjs/lucid/orm'
import WorkflowEngine from '#workflow/workflow_engine'
import { defineWorkflow } from '#workflow/define_workflow'
import testUtils from '@adonisjs/core/services/test_utils'
import { createMember, createOrganization } from '#tests/helpers'

/** The smallest possible domain package: one model and one process. */
class Order extends BaseModel {
  static table = 'test_orders'
  @column({ isPrimary: true })
  declare id: number
  @column()
  declare organizationId: number
  @column()
  declare status: string
  @column()
  declare proofPhoto: string | null
}

const orderWorkflow = defineWorkflow({
  subject: 'order',
  states: ['draft', 'assigned', 'delivered'],
  initial: 'draft',
  transitions: {
    assign: { from: 'draft', to: 'assigned', permission: 'members.manage' },
    deliver: {
      from: 'assigned',
      to: 'delivered',
      permission: 'members.read',
      requires: ['proofPhoto'],
    },
  },
})

const createOrder = (organization: Organization, status: string = orderWorkflow.initial) =>
  Order.create({ organizationId: organization.id, status })

/** No global transaction here: the engine commits for real, so locks and rollbacks are tested as they are. */
test.group('Workflow engine', (group) => {
  let engine: WorkflowEngine

  group.setup(async () => {
    await db.connection().schema.createTable('test_orders', (table) => {
      table.increments('id')
      table.integer('organization_id').notNullable()
      table.string('status').notNullable()
      table.string('proof_photo').nullable()
    })
    return () => db.connection().schema.dropTable('test_orders')
  })
  group.each.setup(async () => {
    engine = await app.container.make(WorkflowEngine)
    return testUtils.db().truncate()
  })

  test('a transition saves the status and its history', async ({ assert }) => {
    const { organization, owner } = await createOrganization('A')
    const order = await createOrder(organization)

    const updated = await engine.apply(orderWorkflow, order, 'assign', owner.membership)

    assert.equal(updated.status, 'assigned')
    const log = await ActivityLog.findByOrFail({ subjectType: 'order', subjectId: order.id })
    assert.equal(log.action, 'assign')
    assert.equal(log.actorId, owner.user.id)
    assert.deepEqual(log.changes, { status: { from: 'draft', to: 'assigned' } })
  })

  test('refuses a wrong status, a missing permission and a foreign organization', async ({
    assert,
  }) => {
    const { organization, owner } = await createOrganization('A')
    const other = await createOrganization('B')
    const member = await createMember(organization, 'member', 'member@example.com')
    const order = await createOrder(organization)

    await assert.rejects(
      () => engine.apply(orderWorkflow, order, 'deliver', owner.membership),
      'Cannot run "deliver" from status "draft"'
    )
    for (const membership of [member.membership, other.owner.membership]) {
      await assert.rejects(
        () => engine.apply(orderWorkflow, order, 'assign', membership),
        'You do not have permission for this action'
      )
    }
    await order.refresh()
    assert.equal(order.status, 'draft')
    assert.lengthOf(await ActivityLog.all(), 0)
  })

  test('required fields can be passed together with the transition', async ({ assert }) => {
    const { organization, owner } = await createOrganization('A')
    const order = await createOrder(organization, 'assigned')

    await assert.rejects(
      () => engine.apply(orderWorkflow, order, 'deliver', owner.membership),
      'Required fields are empty: proofPhoto'
    )
    const updated = await engine.apply(orderWorkflow, order, 'deliver', owner.membership, {
      proofPhoto: 'photo.jpg',
    })
    assert.equal(updated.status, 'delivered')
  })

  test('two parallel identical transitions: only one succeeds', async ({ assert }) => {
    const { organization, owner } = await createOrganization('A')
    const order = await createOrder(organization)

    const results = await Promise.allSettled([
      engine.apply(orderWorkflow, order, 'assign', owner.membership),
      engine.apply(orderWorkflow, order, 'assign', owner.membership),
    ])

    assert.lengthOf(
      results.filter((result) => result.status === 'fulfilled'),
      1
    )
    assert.lengthOf(await ActivityLog.all(), 1)
  })

  test('if the history cannot be saved, the status does not change', async ({ assert }) => {
    const { organization, owner } = await createOrganization('A')
    const order = await createOrder(organization)
    const broken = { ...orderWorkflow, subject: 'x'.repeat(51) }

    await assert.rejects(() => engine.apply(broken, order, 'assign', owner.membership))
    await order.refresh()
    assert.equal(order.status, 'draft')
  })

  test('available() lists only what this member can run now', async ({ assert }) => {
    const { organization, owner } = await createOrganization('A')
    const member = await createMember(organization, 'member', 'member@example.com')
    const order = await createOrder(organization)

    assert.deepEqual(engine.available(orderWorkflow, order, owner.membership), ['assign'])
    assert.deepEqual(engine.available(orderWorkflow, order, member.membership), [])
  })
})
