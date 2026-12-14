import User from '#models/user'
import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import { createMember, createOrganization, createUser, dataOf } from '#tests/helpers'

const PROFILE = '/api/v1/account/profile'

test.group('Users', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('signup saves all profile fields', async ({ client, assert }) => {
    const profile = {
      name: 'Ivan',
      secondName: 'Petrenko',
      contacts: { phone: '+380501234567', telegram: '@ivan_p' },
      socialMedia: { linkedin: 'https://linkedin.com/in/ivan' },
    }
    const response = await client.post('/api/v1/auth/signup').json({
      ...profile,
      email: 'ivan@example.com',
      password: 'secret-pass-1',
      passwordConfirmation: 'secret-pass-1',
    })

    response.assertStatus(201)
    const user = await User.findByOrFail('email', 'ivan@example.com')
    assert.containsSubset(user.serialize(), profile)
    assert.notProperty(dataOf(response).user, 'password')
  })

  test('update changes only the sent fields', async ({ client, assert }) => {
    const user = await createUser('old@example.com')
    const response = await client
      .patch(PROFILE)
      .json({ name: 'Petro', contacts: { phone: '+380501234567' } })
      .loginAs(user)

    response.assertStatus(200)
    const saved = await User.findOrFail(user.id)
    assert.equal(saved.name, 'Petro')
    assert.equal(saved.secondName, 'User')
    assert.equal(saved.email, 'old@example.com')
    assert.deepEqual(saved.contacts, { phone: '+380501234567' })
  })

  test('email: own is accepted, taken is refused', async ({ client }) => {
    const user = await createUser('me@example.com')
    await createUser('taken@example.com')

    const own = await client.patch(PROFILE).json({ email: 'me@example.com' }).loginAs(user)
    own.assertStatus(200)
    const taken = await client.patch(PROFILE).json({ email: 'taken@example.com' }).loginAs(user)
    taken.assertStatus(422)
  })

  test('refuses a wrong phone and a javascript: link', async ({ client }) => {
    const user = await createUser('me@example.com')
    for (const body of [
      { contacts: { phone: 'call me' } },
      { socialMedia: { facebook: 'javascript:alert(1)' } },
    ]) {
      const response = await client
        .patch(PROFILE)
        .json(body as never)
        .loginAs(user)
      response.assertStatus(422)
    }
  })

  test('find and find many work only inside the organization', async ({ client, assert }) => {
    const a = await createOrganization('A')
    const b = await createOrganization('B')
    const url = `/api/v1/organizations/${a.organization.id}/users`

    const list = await client.get(url).loginAs(a.owner.user)
    assert.deepEqual(
      dataOf(list).map((user: { id: number }) => user.id),
      [a.owner.user.id]
    )
    const own = await client.get(`${url}/${a.owner.user.id}`).loginAs(a.owner.user)
    own.assertStatus(200)
    const foreign = await client.get(`${url}/${b.owner.user.id}`).loginAs(a.owner.user)
    foreign.assertStatus(404)
  })

  test('search ignores case and treats % literally', async ({ client, assert }) => {
    const { organization, owner } = await createOrganization('A')
    await createMember(organization, 'member', 'olena@example.com')
    const search = async (value: string) => {
      const response = await client
        .get(`/api/v1/organizations/${organization.id}/users`)
        .qs({ search: value })
        .loginAs(owner.user)
      response.assertStatus(200)
      return dataOf(response)
    }

    assert.lengthOf(await search('OLENA'), 1)
    assert.lengthOf(await search('%'), 0)
  })

  test('delete removes the account, but not the last owner', async ({ client, assert }) => {
    const { organization, owner } = await createOrganization('A')
    const { user } = await createMember(organization, 'member', 'member@example.com')

    const deleted = await client.delete(PROFILE).loginAs(user)
    deleted.assertStatus(204)
    assert.isNull(await User.find(user.id))

    const lastOwner = await client.delete(PROFILE).loginAs(owner.user)
    lastOwner.assertStatus(409)
    await createMember(organization, 'owner', 'second@example.com')
    const withSuccessor = await client.delete(PROFILE).loginAs(owner.user)
    withSuccessor.assertStatus(204)
  })
})
