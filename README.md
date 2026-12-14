# adonis-core

A reusable API core on [AdonisJS](https://docs.adonisjs.com): accounts, organizations, roles, invitations, an activity log and a workflow engine. Business domains are added on top of it in `domains/`; the first one is `logistics` (shipments).

## Quick start

You need Node.js 24 and Docker.

```sh
npm install
cp .env.example .env
node ace generate:key        # writes APP_KEY to .env
docker compose up -d         # PostgreSQL on port 5434, with the databases app and app_test
node ace migration:run
npm run dev
```

- API: <http://localhost:3333/api/v1>
- **API docs (Swagger UI): <http://localhost:3333/docs>**
- OpenAPI document: <http://localhost:3333/docs/openapi.json>

The docs are not served in production.

## Commands

| Command                | What it does                               |
| ---------------------- | ------------------------------------------ |
| `npm run dev`          | Server with hot reload                     |
| `npm test`             | Tests on the `app_test` database           |
| `npm run typecheck`    | Type check                                 |
| `npm run lint`         | ESLint                                     |
| `npm run format`       | Prettier                                   |
| `npm run build`        | Production build in `build/`               |
| `node ace list:routes` | All routes with their names and middleware |

## Structure

| Path                 | What is there                                                             |
| -------------------- | ------------------------------------------------------------------------- |
| `app/controllers`    | Validate the request, call a service or a repository, return the response |
| `app/validators`     | Shape of the incoming data (request DTO)                                  |
| `app/transformers`   | Shape of the response (response DTO)                                      |
| `app/services`       | Business rules and transactions                                           |
| `app/repositories`   | Database queries                                                          |
| `app/models`         | Models: relations, getters, narrowed column types                         |
| `app/workflow`       | Engine for status transitions                                             |
| `app/openapi`        | API docs                                                                  |
| `config/access.ts`   | Roles and permissions                                                     |
| `database/schema.ts` | **Generated** from the tables by `migration:run`, do not edit             |
| `.adonisjs`          | **Generated** by AdonisJS, do not edit                                    |
| `domains/<name>`     | Everything that belongs to one business domain                            |

## Main rules

- **Organizations are isolated.** Routes of an organization use `middleware.organization()`, and every query filters by `organizationId`. A stranger gets 404, not 403.
- **Permissions, not roles.** Code checks a permission (`middleware.can('members.manage')`); which role has it is decided only in `config/access.ts`.
- **A status changes only through the workflow engine.** It locks the row, checks the transition and writes the history.
- **A change and its activity log entry are saved in one transaction.**

## How to add an entity

The table comes first: column types are generated from it, so there is no separate interface to write.

1. **Migration:** `node ace make:migration products --folder=database/migrations`
2. **`node ace migration:run`** creates the table and updates `database/schema.ts`.
3. **Model** in `app/models`: `class Product extends ProductSchema`. Describe an interface only for JSON columns, like `UserContacts` in `user.ts`.
4. **Validator** in `app/validators`.
5. **Repository** in `app/repositories`, when queries are reused or not trivial.
6. **Service** in `app/services`, when there are business rules or a transaction.
7. **Transformer** in `app/transformers`.
8. **Controller** in `app/controllers`.
9. **Permissions** in `config/access.ts` and **routes** in `start/routes.ts`.
10. **API docs** in `app/openapi/core.ts`, see below.
11. **Tests** in `tests/functional`.

### In a domain

Everything except permissions and tests lives together in `domains/<name>`, see `domains/logistics`. A new domain is connected in three places:

- routes: `preloads` in `adonisrc.ts`
- migrations: `migrations.paths` in `config/database.ts`
- API docs: `modules` in `app/openapi/document.ts`

## API docs

Most of the document is generated from the code: paths, auth and permissions come from the routes, request schemas from the validators. By hand you write only the summary, the response and the errors of business rules:

```ts
'products.store': {              // the route name, see "node ace list:routes"
  tag: 'Products',
  summary: 'Create a product',
  body: productValidator,        // or "query" for GET
  status: 201,
  response: data(ref('Product')),
  errors: { 409: 'This SKU already exists' },
},
```

Describe the response once in `schemas` with `transformed<ProductTransformer>({ ... })`.

It cannot silently get out of date: a route without docs fails `npm test`, and a transformer field without docs fails `npm run typecheck`.

## Production

```sh
npm run build
cd build
npm ci --omit=dev
node ace migration:run --force
node bin/server.js
```

Set the variables from `.env.example` in the environment, with `NODE_ENV=production`. Allowed browser origins are listed in `config/cors.ts`; the list is empty by default.
