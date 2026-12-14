import { coreDocs } from '#openapi/core'
import router from '@adonisjs/core/services/router'
import { logisticsDocs } from '#domains/logistics/openapi'
import { arrayOf, object, ref, string, type Operation, type Schema } from '#openapi/define'

/** Add the docs of a new domain here. */
const modules = [coreDocs, logisticsDocs]

export const operations: Record<string, Operation> = Object.assign(
  {},
  ...modules.map((module) => module.operations)
)

const errorSchemas: Record<string, Schema> = {
  Error: {
    description: 'Either one `message` or a list of `errors`, depending on where it was raised.',
    anyOf: [object({ message: string }), object({ errors: arrayOf(object({ message: string })) })],
  },
  ValidationError: object({
    errors: arrayOf(object({ message: string, rule: string, field: string })),
  }),
}

const json = (schema: Schema) => ({ 'application/json': { schema } })

/** Routes that must be documented: everything under /api. */
export function apiRoutes() {
  return Object.values(router.toJSON())
    .flat()
    .filter((route) => route.pattern.startsWith('/api/'))
    .map((route) => {
      const middleware = [...route.middleware.all()].map((item) => ({
        name: item.name ?? '',
        args: 'args' in item ? item.args : undefined,
      }))
      return {
        name: route.name ?? route.pattern,
        method: route.methods.find((method) => method !== 'HEAD')!.toLowerCase(),
        path: route.pattern.replace(/:(\w+)/g, '{$1}'),
        params: [...route.pattern.matchAll(/:(\w+)/g)].map((match) => match[1]),
        needsAuth: middleware.some(({ name }) => name === 'auth'),
        isThrottled: middleware.some(({ name }) => name.endsWith('Throttle')),
        permissions: middleware
          .filter(({ name }) => name === 'can')
          .map(({ args }) => String(args)),
      }
    })
}
type ApiRoute = ReturnType<typeof apiRoutes>[number]

function parameters(route: ApiRoute, operation: Operation) {
  const query = (operation.query?.toJSONSchema() ?? {}) as {
    properties?: Record<string, Schema>
    required?: string[]
  }
  return [
    ...route.params.map((name) => ({
      name,
      in: 'path',
      required: true,
      schema: { type: 'integer' },
    })),
    ...Object.entries(query.properties ?? {}).map(([name, schema]) => ({
      name,
      in: 'query',
      required: query.required?.includes(name) ?? false,
      schema,
    })),
  ]
}

function errors(route: ApiRoute, operation: Operation): Record<number, string> {
  const result: Record<number, string[]> = {}
  const add = (status: number | string, text: string) => (result[Number(status)] ??= []).push(text)

  if (route.needsAuth) add(401, 'The access token is missing, invalid or expired')
  if (route.permissions.length > 0) add(403, 'Your role does not have the permission')
  if (route.params.length > 0) add(404, 'Not found, or you have no access to it')
  if (operation.body || operation.query) add(422, 'Validation failed')
  if (route.isThrottled) add(429, 'Too many requests, see the `Retry-After` header')
  for (const [status, text] of Object.entries(operation.errors ?? {})) add(status, text)

  return Object.fromEntries(
    Object.entries(result).map(([status, texts]) => [status, texts.join('. ')])
  )
}

function describe(route: ApiRoute, operation: Operation) {
  const permissions = route.permissions.map((permission) => `\`${permission}\``).join(', ')
  const description = [operation.description, permissions && `Permissions: ${permissions}.`]

  return {
    operationId: route.name,
    tags: [operation.tag],
    summary: operation.summary,
    description: description.filter(Boolean).join('\n\n'),
    ...(route.needsAuth ? { security: [{ accessToken: [] }] } : {}),
    parameters: parameters(route, operation),
    ...(operation.body
      ? { requestBody: { required: true, content: json(operation.body.toJSONSchema() as Schema) } }
      : {}),
    responses: {
      [operation.status ?? 200]: {
        description: 'Success',
        ...(operation.response ? { content: json(operation.response) } : {}),
      },
      ...Object.fromEntries(
        Object.entries(errors(route, operation)).map(([status, text]) => [
          status,
          {
            description: text,
            content: json(
              status !== '422'
                ? ref('Error')
                : operation.errors?.[422]
                  ? { anyOf: [ref('ValidationError'), ref('Error')] }
                  : ref('ValidationError')
            ),
          },
        ])
      ),
    },
  }
}

/** Built from the real routes: paths, auth, permissions and params are never written by hand. */
export function buildDocument() {
  const paths: Record<string, Record<string, object>> = {}
  for (const route of apiRoutes()) {
    const operation = operations[route.name]
    if (!operation) continue
    paths[route.path] = { ...paths[route.path], [route.method]: describe(route, operation) }
  }

  return {
    openapi: '3.1.0',
    info: {
      title: 'adonis-core API',
      version: '1',
      description:
        'Log in, press **Authorize** and paste the `accessToken`. ' +
        'It lives 15 minutes; get a new one with the refresh token.',
    },
    servers: [{ url: '/' }],
    paths,
    components: {
      securitySchemes: { accessToken: { type: 'http', scheme: 'bearer' } },
      schemas: Object.assign({}, errorSchemas, ...modules.map((module) => module.schemas)),
    },
  }
}
