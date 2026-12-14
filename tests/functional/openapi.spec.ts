import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import { createOrganization } from '#tests/helpers'
import { apiRoutes, buildDocument, operations } from '#openapi/document'

test.group('OpenAPI', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('every API route is documented, and nothing else', ({ assert }) => {
    const routes = apiRoutes().map((route) => route.name)
    assert.sameMembers(Object.keys(operations), routes)
  })

  test('every $ref points to an existing schema', ({ assert }) => {
    const document = buildDocument()
    const refs = [...JSON.stringify(document).matchAll(/#\/components\/schemas\/(\w+)/g)]

    assert.isNotEmpty(refs)
    for (const [, name] of refs) assert.property(document.components.schemas, name)
  })

  test('takes auth, permissions and request schemas from the code', ({ assert }) => {
    const { paths } = buildDocument()

    assert.containsSubset(paths['/api/v1/organizations/{organizationId}/shipments'].post, {
      description: 'Permissions: `shipments.read`, `shipments.create`.',
      security: [{ accessToken: [] }],
      requestBody: {
        content: {
          'application/json': { schema: { required: ['pickupAddress', 'deliveryAddress'] } },
        },
      },
      responses: { 201: {}, 401: {}, 403: {}, 404: {}, 422: {} },
    })
    assert.notProperty(paths['/api/v1/auth/login'].post, 'security')
    assert.containsSubset(paths['/api/v1/auth/login'].post, { responses: { 400: {}, 429: {} } })
  })

  test('a real page has the documented pagination', async ({ client, assert }) => {
    const { organization, owner } = await createOrganization('A')
    const response = await client
      .get(`/api/v1/organizations/${organization.id}/users`)
      .loginAs(owner.user)

    const body = response.body() as unknown as { metadata: object }
    assert.sameMembers(Object.keys(body), ['data', 'metadata'])
    const { PaginationMeta } = buildDocument().components.schemas
    assert.sameMembers(Object.keys(body.metadata), PaginationMeta.required)
  })

  test('serves the page and only the listed assets', async ({ client, assert }) => {
    const html = await client.get('/docs')
    html.assertStatus(200)
    assert.include(html.text(), 'swagger-ui')

    const file = (name: string) => client.get(`/docs/assets/${name}`)
    const css = await file('swagger-ui.css')
    css.assertStatus(200)
    const other = await file('package.json')
    other.assertStatus(404)
  })
})
