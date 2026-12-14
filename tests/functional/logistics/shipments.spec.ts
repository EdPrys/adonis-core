import { test } from '@japa/runner'
import type User from '#models/user'
import type { Role } from '#config/access'
import type { ApiClient } from '@japa/api-client'
import Shipment from '#domains/logistics/shipment'
import testUtils from '@adonisjs/core/services/test_utils'
import { createMember, createOrganization, dataOf } from '#tests/helpers'

async function createCompany(name: string) {
  const { organization, owner } = await createOrganization(name)
  const create = async (role: Role, who: string = role) => {
    const { user } = await createMember(organization, role, `${who}@${name.toLowerCase()}.test`)
    return user
  }
  return {
    organization,
    owner: owner.user,
    dispatcher: await create('dispatcher'),
    driver: await create('driver'),
    otherDriver: await create('driver', 'driver2'),
    member: await create('member'),
    url: (path = '') => `/api/v1/organizations/${organization.id}/shipments${path}`,
  }
}
type Company = Awaited<ReturnType<typeof createCompany>>

const post = (client: ApiClient, url: string, user: User, body: object = {}) =>
  client.post(url).json(body).loginAs(user)

async function createShipment(client: ApiClient, company: Company): Promise<number> {
  const response = await post(client, company.url(), company.dispatcher, {
    pickupAddress: 'Kyiv, Khreshchatyk 1',
    deliveryAddress: 'Lviv, Rynok 1',
  })
  response.assertStatus(201)
  return dataOf(response).shipment.id
}

async function createAssigned(client: ApiClient, company: Company): Promise<number> {
  const id = await createShipment(client, company)
  const response = await post(client, company.url(`/${id}/assign`), company.dispatcher, {
    driverId: company.driver.id,
  })
  response.assertStatus(200)
  return id
}

test.group('Logistics: shipments', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('the full path from draft to delivered, with history', async ({ client, assert }) => {
    const company = await createCompany('A')
    const id = await createAssigned(client, company)

    const assigned = await client.get(company.url(`/${id}`)).loginAs(company.driver)
    assert.equal(dataOf(assigned).shipment.driver.id, company.driver.id)
    assert.deepEqual(dataOf(assigned).actions, ['start'])

    const started = await post(client, company.url(`/${id}/start`), company.driver)
    started.assertStatus(200)
    const delivered = await post(client, company.url(`/${id}/deliver`), company.driver, {
      receivedBy: 'Olena K.',
    })
    delivered.assertStatus(200)
    assert.equal(dataOf(delivered).shipment.status, 'delivered')
    assert.deepEqual(dataOf(delivered).actions, [])

    const history = await client
      .get(`/api/v1/organizations/${company.organization.id}/activity`)
      .qs({ subjectType: 'shipment', subjectId: id })
      .loginAs(company.owner)
    assert.deepEqual(
      dataOf(history).map((entry: { action: string }) => entry.action),
      ['deliver', 'start', 'assign', 'created']
    )
  })

  test('a driver sees and moves only their own shipments', async ({ client, assert }) => {
    const company = await createCompany('A')
    const id = await createAssigned(client, company)
    await createShipment(client, company)

    const own = await client.get(company.url()).loginAs(company.driver)
    assert.deepEqual(
      dataOf(own).map((shipment: { id: number }) => shipment.id),
      [id]
    )
    const all = await client.get(company.url()).loginAs(company.dispatcher)
    assert.lengthOf(dataOf(all), 2)

    const foreignShow = await client.get(company.url(`/${id}`)).loginAs(company.otherDriver)
    foreignShow.assertStatus(404)
    const foreignStart = await post(client, company.url(`/${id}/start`), company.otherDriver)
    foreignStart.assertStatus(404)
  })

  test('another company cannot reach the shipment', async ({ client }) => {
    const a = await createCompany('A')
    const b = await createCompany('B')
    const id = await createShipment(client, a)

    const throughTheirs = await client.get(b.url(`/${id}`)).loginAs(b.owner)
    throughTheirs.assertStatus(404)
    const direct = await client.get(a.url(`/${id}`)).loginAs(b.owner)
    direct.assertStatus(404)
  })

  test('roles: who may create, assign and drive', async ({ client }) => {
    const company = await createCompany('A')
    const id = await createAssigned(client, company)
    const body = { pickupAddress: 'Kyiv 1', deliveryAddress: 'Lviv 1' }

    const driverCreates = await post(client, company.url(), company.driver, body)
    driverCreates.assertStatus(403)
    const memberReads = await client.get(company.url()).loginAs(company.member)
    memberReads.assertStatus(403)
    const dispatcherStarts = await post(client, company.url(`/${id}/start`), company.dispatcher)
    dispatcherStarts.assertStatus(403)
  })

  test('only a driver of the same company can be assigned', async ({ client, assert }) => {
    const a = await createCompany('A')
    const b = await createCompany('B')
    const id = await createShipment(client, a)

    for (const driverId of [a.member.id, b.driver.id, 2_000_000_000]) {
      const response = await post(client, a.url(`/${id}/assign`), a.dispatcher, { driverId })
      response.assertStatus(422)
    }
    const shipment = await Shipment.findOrFail(id)
    assert.equal(shipment.status, 'draft')
  })

  test('steps cannot be skipped and the receiver is required', async ({ client }) => {
    const company = await createCompany('A')
    const id = await createAssigned(client, company)
    const deliver = company.url(`/${id}/deliver`)

    const skipped = await post(client, deliver, company.driver, { receivedBy: 'Olena K.' })
    skipped.assertStatus(409)
    const withoutReceiver = await post(client, deliver, company.driver)
    withoutReceiver.assertStatus(422)
  })
})
