import { DateTime } from 'luxon'
import { test } from '@japa/runner'
import Membership from '#models/membership'
import Invitation from '#models/invitation'
import ActivityLog from '#models/activity_log'
import testUtils from '@adonisjs/core/services/test_utils'
import { createMember, createOrganization, createUser, dataOf } from '#tests/helpers'

const url = (organizationId: number, path = '') => `/api/v1/organizations/${organizationId}${path}`

test.group('Organizations', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('the creator becomes the owner and the action is logged', async ({ client, assert }) => {
    const user = await createUser('founder@example.com')
    const created = await client.post('/api/v1/organizations').json({ name: 'Acme' }).loginAs(user)

    created.assertStatus(201)
    assert.equal(dataOf(created).myRole, 'owner')

    const logs = await client.get(url(dataOf(created).id, '/activity')).loginAs(user)
    logs.assertStatus(200)
    assert.equal(dataOf(logs)[0].action, 'created')
    assert.equal(dataOf(logs)[0].actor.id, user.id)
  })

  test('a stranger gets 404 everywhere and does not see the organization in the list', async ({
    client,
    assert,
  }) => {
    const a = await createOrganization('A')
    const b = await createOrganization('B')

    for (const path of ['', '/members', '/invitations', '/activity']) {
      const response = await client.get(url(a.organization.id, path)).loginAs(b.owner.user)
      response.assertStatus(404)
    }
    const list = await client.get('/api/v1/organizations').loginAs(b.owner.user)
    assert.deepEqual(
      dataOf(list).map((item: { id: number }) => item.id),
      [b.organization.id]
    )
  })

  test('an owner cannot touch members of another organization through their own', async ({
    client,
    assert,
  }) => {
    const a = await createOrganization('A')
    const b = await createOrganization('B')
    const victim = await createMember(b.organization, 'member', 'victim@example.com')

    const response = await client
      .delete(url(a.organization.id, `/members/${victim.membership.id}`))
      .loginAs(a.owner.user)

    response.assertStatus(404)
    assert.isNotNull(await Membership.find(victim.membership.id))
  })

  test('a member can read members but not manage them', async ({ client }) => {
    const { organization, owner } = await createOrganization('A')
    const { user } = await createMember(organization, 'member', 'member@example.com')

    const list = await client.get(url(organization.id, '/members')).loginAs(user)
    list.assertStatus(200)
    const remove = await client
      .delete(url(organization.id, `/members/${owner.membership.id}`))
      .loginAs(user)
    remove.assertStatus(403)
  })

  test('an admin cannot create, demote or remove an owner', async ({ client }) => {
    const { organization, owner } = await createOrganization('A')
    const admin = await createMember(organization, 'admin', 'admin@example.com')
    const ownerUrl = url(organization.id, `/members/${owner.membership.id}`)

    const promoteSelf = await client
      .patch(url(organization.id, `/members/${admin.membership.id}`))
      .json({ role: 'owner' })
      .loginAs(admin.user)
    promoteSelf.assertStatus(403)
    const demote = await client.patch(ownerUrl).json({ role: 'member' }).loginAs(admin.user)
    demote.assertStatus(403)
    const remove = await client.delete(ownerUrl).loginAs(admin.user)
    remove.assertStatus(403)
    const invite = await client
      .post(url(organization.id, '/invitations'))
      .json({ email: 'new@example.com', role: 'owner' })
      .loginAs(admin.user)
    invite.assertStatus(403)
  })

  test('the last owner cannot be demoted or removed', async ({ client }) => {
    const { organization, owner } = await createOrganization('A')
    const ownerUrl = url(organization.id, `/members/${owner.membership.id}`)

    const demote = await client.patch(ownerUrl).json({ role: 'admin' }).loginAs(owner.user)
    demote.assertStatus(409)
    const remove = await client.delete(ownerUrl).loginAs(owner.user)
    remove.assertStatus(409)
  })

  test('a role change is logged with the old and the new value', async ({ client, assert }) => {
    const { organization, owner } = await createOrganization('A')
    const { membership } = await createMember(organization, 'member', 'member@example.com')

    const response = await client
      .patch(url(organization.id, `/members/${membership.id}`))
      .json({ role: 'admin' })
      .loginAs(owner.user)

    response.assertStatus(200)
    const log = await ActivityLog.findByOrFail('action', 'role_changed')
    assert.deepEqual(log.changes, { role: { from: 'member', to: 'admin' } })
  })
})

test.group('Invitations', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('the invited user joins with the given role, the token works once', async ({
    client,
    assert,
  }) => {
    const { organization, owner } = await createOrganization('A')
    const guest = await createUser('guest@example.com')
    const invited = await client
      .post(url(organization.id, '/invitations'))
      .json({ email: 'Guest@Example.com', role: 'admin' })
      .loginAs(owner.user)
    invited.assertStatus(201)
    const { token } = dataOf(invited)

    const accepted = await client.post('/api/v1/invitations/accept').json({ token }).loginAs(guest)
    accepted.assertStatus(200)
    assert.equal(dataOf(accepted).myRole, 'admin')

    const again = await client.post('/api/v1/invitations/accept').json({ token }).loginAs(guest)
    again.assertStatus(404)
  })

  test("someone else's and expired tokens are refused", async ({ client }) => {
    const { organization, owner } = await createOrganization('A')
    const guest = await createUser('guest@example.com')
    const thief = await createUser('thief@example.com')
    const invited = await client
      .post(url(organization.id, '/invitations'))
      .json({ email: guest.email, role: 'member' })
      .loginAs(owner.user)
    const { token, invitation } = dataOf(invited)

    const stolen = await client.post('/api/v1/invitations/accept').json({ token }).loginAs(thief)
    stolen.assertStatus(404)

    await Invitation.query()
      .where('id', invitation.id)
      .update({ expiresAt: DateTime.now().minus({ minutes: 1 }).toSQL() })
    const expired = await client.post('/api/v1/invitations/accept').json({ token }).loginAs(guest)
    expired.assertStatus(404)
  })

  test('an existing member cannot be invited again', async ({ client }) => {
    const { organization, owner } = await createOrganization('A')
    const response = await client
      .post(url(organization.id, '/invitations'))
      .json({ email: owner.user.email, role: 'member' })
      .loginAs(owner.user)
    response.assertStatus(409)
  })
})
