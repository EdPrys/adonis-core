/** A JSON Schema object, as OpenAPI 3.1 uses it. */
export type Schema = Record<string, unknown>

/** Any VineJS validator: the request part of the docs is generated from it. */
export interface DocumentedValidator {
  toJSONSchema(): object
}

export interface Operation {
  tag: string
  summary: string
  description?: string
  body?: DocumentedValidator
  query?: DocumentedValidator
  /** 200 by default */
  status?: number
  /** Leave out when the response has no body (204) */
  response?: Schema
  /**
   * Only the errors of the business rules. 401, 403, 404, 422 and 429 that come from middleware,
   * validators and route params are added by the document builder.
   */
  errors?: Record<number, string>
}

/** The docs of one module: the core or one domain. */
export interface ApiDocs {
  schemas: Record<string, Schema>
  /** The key is the route name, see "node ace list:routes" */
  operations: Record<string, Operation>
}

export const integer: Schema = { type: 'integer' }
export const string: Schema = { type: 'string' }
export const dateTime: Schema = { type: 'string', format: 'date-time' }

export const nullable = (schema: Schema): Schema => ({ anyOf: [schema, { type: 'null' }] })
export const ref = (name: string): Schema => ({ $ref: `#/components/schemas/${name}` })
export const arrayOf = (items: Schema): Schema => ({ type: 'array', items })

export const object = (properties: Record<string, Schema>): Schema => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
})

/**
 * The response of a transformer. The compiler checks that exactly its fields are described:
 *
 *   transformed<UserTransformer>({ id: integer, ... })
 */
export const transformed = <T extends { toObject(): object }>(
  properties: Record<keyof ReturnType<T['toObject']>, Schema>
): Schema => object(properties)

/** What ctx.serialize() returns. */
export const data = (schema: Schema): Schema => object({ data: schema })
export const page = (items: Schema): Schema =>
  object({ data: arrayOf(items), metadata: ref('PaginationMeta') })
