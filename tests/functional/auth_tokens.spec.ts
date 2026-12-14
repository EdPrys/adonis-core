import { test } from '@japa/runner'
import limiter from '@adonisjs/limiter/services/main'
import testUtils from '@adonisjs/core/services/test_utils'
import { dataOf } from '#tests/helpers'

const signupBody = (email: string) => ({
  name: 'Ivan',
  secondName: 'Petrenko',
  email,
  password: 'secret-pass-1',
  passwordConfirmation: 'secret-pass-1',
})

test.group('Auth tokens: access + refresh', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())
  group.each.setup(() => limiter.clear())

  test('signup returns an access token and a refresh token', async ({ client, assert }) => {
    const response = await client.post('/api/v1/auth/signup').json(signupBody('signup@example.com'))

    response.assertStatus(201)
    const body = response.body().data
    assert.match(body.accessToken, /^oat_/)
    assert.match(body.refreshToken, /^ort_/)
    assert.isAbove(
      new Date(body.refreshTokenExpiresAt!).getTime(),
      new Date(body.accessTokenExpiresAt!).getTime()
    )
    assert.equal(body.user.email, 'signup@example.com')
  })

  test('login returns a new pair and the access token opens the profile', async ({
    client,
    assert,
  }) => {
    await client.post('/api/v1/auth/signup').json(signupBody('login@example.com'))
    const login = await client
      .post('/api/v1/auth/login')
      .json({ email: 'login@example.com', password: 'secret-pass-1' })

    login.assertStatus(200)
    const profile = await client
      .get('/api/v1/account/profile')
      .bearerToken(login.body().data.accessToken)
    profile.assertStatus(200)
    assert.equal(dataOf(profile).email, 'login@example.com')
  })

  test('refresh rotates: a new pair works, the used refresh token is refused', async ({
    client,
    assert,
  }) => {
    const signup = await client.post('/api/v1/auth/signup').json(signupBody('rotate@example.com'))
    const first = signup.body().data

    const refreshed = await client
      .post('/api/v1/auth/refresh')
      .json({ refreshToken: first.refreshToken })
    refreshed.assertStatus(200)
    assert.notEqual(refreshed.body().data.refreshToken, first.refreshToken)
    assert.notEqual(refreshed.body().data.accessToken, first.accessToken)

    const profile = await client
      .get('/api/v1/account/profile')
      .bearerToken(refreshed.body().data.accessToken)
    profile.assertStatus(200)

    const reused = await client
      .post('/api/v1/auth/refresh')
      .json({ refreshToken: first.refreshToken })
    reused.assertStatus(401)
  })

  test('an unknown or malformed refresh token is refused', async ({ client }) => {
    const unknown = await client
      .post('/api/v1/auth/refresh')
      .json({ refreshToken: 'ort_bm90LWEtdG9rZW4' })
    unknown.assertStatus(401)

    const missing = await client.post('/api/v1/auth/refresh').json({} as never)
    missing.assertStatus(422)
  })

  test('tokens are not interchangeable', async ({ client }) => {
    const signup = await client.post('/api/v1/auth/signup').json(signupBody('swap@example.com'))
    const { accessToken, refreshToken } = signup.body().data

    const refreshAsAccess = await client.get('/api/v1/account/profile').bearerToken(refreshToken)
    refreshAsAccess.assertStatus(401)

    const accessAsRefresh = await client
      .post('/api/v1/auth/refresh')
      .json({ refreshToken: accessToken })
    accessAsRefresh.assertStatus(401)
  })

  test('logout ends the access token and the given refresh token', async ({ client }) => {
    const signup = await client.post('/api/v1/auth/signup').json(signupBody('logout@example.com'))
    const { accessToken, refreshToken } = signup.body().data

    const logout = await client
      .post('/api/v1/account/logout')
      .bearerToken(accessToken)
      .json({ refreshToken })
    logout.assertStatus(200)

    const profile = await client.get('/api/v1/account/profile').bearerToken(accessToken)
    profile.assertStatus(401)
    const refresh = await client.post('/api/v1/auth/refresh').json({ refreshToken })
    refresh.assertStatus(401)
  })

  test('logout cannot revoke another user’s refresh token', async ({ client }) => {
    const signupA = await client.post('/api/v1/auth/signup').json(signupBody('a@example.com'))
    const signupB = await client.post('/api/v1/auth/signup').json(signupBody('b@example.com'))
    const a = signupA.body().data
    const b = signupB.body().data

    await client
      .post('/api/v1/account/logout')
      .bearerToken(a.accessToken)
      .json({ refreshToken: b.refreshToken })

    const refresh = await client.post('/api/v1/auth/refresh').json({ refreshToken: b.refreshToken })
    refresh.assertStatus(200)
  })

  test('login is throttled after 5 attempts for one email, other emails still work', async ({
    client,
  }) => {
    const attempt = (email: string) =>
      client.post('/api/v1/auth/login').json({ email, password: 'wrong-password' })

    for (let i = 0; i < 5; i++) {
      const response = await attempt('victim@example.com')
      response.assertStatus(400)
    }
    const blocked = await attempt('VICTIM@example.com')
    blocked.assertStatus(429)
    const other = await attempt('other@example.com')
    other.assertStatus(400)
  })
})
