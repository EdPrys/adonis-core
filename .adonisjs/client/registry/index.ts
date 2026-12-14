/* eslint-disable prettier/prettier */
import type { AdonisEndpoint } from '@tuyau/core/types'
import type { Registry } from './schema.d.ts'
import type { ApiDefinition } from './tree.d.ts'

export type { Route, Path } from './schema.d.ts'

const placeholder: any = {}

const routes = {
  'auth.new_account.store': {
    methods: ["POST"],
    pattern: '/api/v1/auth/signup',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"signup"]],
    types: placeholder as Registry['auth.new_account.store']['types'],
  },
  'auth.access_tokens.store': {
    methods: ["POST"],
    pattern: '/api/v1/auth/login',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"login"]],
    types: placeholder as Registry['auth.access_tokens.store']['types'],
  },
  'auth.refresh_tokens.store': {
    methods: ["POST"],
    pattern: '/api/v1/auth/refresh',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"refresh"]],
    types: placeholder as Registry['auth.refresh_tokens.store']['types'],
  },
  'profile.profile.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/account/profile',
    tokens: [[0,"api"],[0,"v1"],[0,"account"],[0,"profile"]],
    types: placeholder as Registry['profile.profile.show']['types'],
  },
  'profile.profile.update': {
    methods: ["PATCH"],
    pattern: '/api/v1/account/profile',
    tokens: [[0,"api"],[0,"v1"],[0,"account"],[0,"profile"]],
    types: placeholder as Registry['profile.profile.update']['types'],
  },
  'profile.profile.destroy': {
    methods: ["DELETE"],
    pattern: '/api/v1/account/profile',
    tokens: [[0,"api"],[0,"v1"],[0,"account"],[0,"profile"]],
    types: placeholder as Registry['profile.profile.destroy']['types'],
  },
  'profile.access_tokens.destroy': {
    methods: ["POST"],
    pattern: '/api/v1/account/logout',
    tokens: [[0,"api"],[0,"v1"],[0,"account"],[0,"logout"]],
    types: placeholder as Registry['profile.access_tokens.destroy']['types'],
  },
  'organizations.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/organizations',
    tokens: [[0,"api"],[0,"v1"],[0,"organizations"]],
    types: placeholder as Registry['organizations.index']['types'],
  },
  'organizations.store': {
    methods: ["POST"],
    pattern: '/api/v1/organizations',
    tokens: [[0,"api"],[0,"v1"],[0,"organizations"]],
    types: placeholder as Registry['organizations.store']['types'],
  },
  'invitations.accept': {
    methods: ["POST"],
    pattern: '/api/v1/invitations/accept',
    tokens: [[0,"api"],[0,"v1"],[0,"invitations"],[0,"accept"]],
    types: placeholder as Registry['invitations.accept']['types'],
  },
  'organizations.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/organizations/:organizationId',
    tokens: [[0,"api"],[0,"v1"],[0,"organizations"],[1,"organizationId"]],
    types: placeholder as Registry['organizations.show']['types'],
  },
  'organizations.update': {
    methods: ["PATCH"],
    pattern: '/api/v1/organizations/:organizationId',
    tokens: [[0,"api"],[0,"v1"],[0,"organizations"],[1,"organizationId"]],
    types: placeholder as Registry['organizations.update']['types'],
  },
  'users.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/organizations/:organizationId/users',
    tokens: [[0,"api"],[0,"v1"],[0,"organizations"],[1,"organizationId"],[0,"users"]],
    types: placeholder as Registry['users.index']['types'],
  },
  'users.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/organizations/:organizationId/users/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"organizations"],[1,"organizationId"],[0,"users"],[1,"id"]],
    types: placeholder as Registry['users.show']['types'],
  },
  'members.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/organizations/:organizationId/members',
    tokens: [[0,"api"],[0,"v1"],[0,"organizations"],[1,"organizationId"],[0,"members"]],
    types: placeholder as Registry['members.index']['types'],
  },
  'members.update': {
    methods: ["PATCH"],
    pattern: '/api/v1/organizations/:organizationId/members/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"organizations"],[1,"organizationId"],[0,"members"],[1,"id"]],
    types: placeholder as Registry['members.update']['types'],
  },
  'members.destroy': {
    methods: ["DELETE"],
    pattern: '/api/v1/organizations/:organizationId/members/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"organizations"],[1,"organizationId"],[0,"members"],[1,"id"]],
    types: placeholder as Registry['members.destroy']['types'],
  },
  'invitations.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/organizations/:organizationId/invitations',
    tokens: [[0,"api"],[0,"v1"],[0,"organizations"],[1,"organizationId"],[0,"invitations"]],
    types: placeholder as Registry['invitations.index']['types'],
  },
  'invitations.store': {
    methods: ["POST"],
    pattern: '/api/v1/organizations/:organizationId/invitations',
    tokens: [[0,"api"],[0,"v1"],[0,"organizations"],[1,"organizationId"],[0,"invitations"]],
    types: placeholder as Registry['invitations.store']['types'],
  },
  'invitations.destroy': {
    methods: ["DELETE"],
    pattern: '/api/v1/organizations/:organizationId/invitations/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"organizations"],[1,"organizationId"],[0,"invitations"],[1,"id"]],
    types: placeholder as Registry['invitations.destroy']['types'],
  },
  'activity_logs.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/organizations/:organizationId/activity',
    tokens: [[0,"api"],[0,"v1"],[0,"organizations"],[1,"organizationId"],[0,"activity"]],
    types: placeholder as Registry['activity_logs.index']['types'],
  },
  'shipments.shipments.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/organizations/:organizationId/shipments',
    tokens: [[0,"api"],[0,"v1"],[0,"organizations"],[1,"organizationId"],[0,"shipments"]],
    types: placeholder as Registry['shipments.shipments.index']['types'],
  },
  'shipments.shipments.store': {
    methods: ["POST"],
    pattern: '/api/v1/organizations/:organizationId/shipments',
    tokens: [[0,"api"],[0,"v1"],[0,"organizations"],[1,"organizationId"],[0,"shipments"]],
    types: placeholder as Registry['shipments.shipments.store']['types'],
  },
  'shipments.shipments.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/organizations/:organizationId/shipments/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"organizations"],[1,"organizationId"],[0,"shipments"],[1,"id"]],
    types: placeholder as Registry['shipments.shipments.show']['types'],
  },
  'shipments.shipments.assign': {
    methods: ["POST"],
    pattern: '/api/v1/organizations/:organizationId/shipments/:id/assign',
    tokens: [[0,"api"],[0,"v1"],[0,"organizations"],[1,"organizationId"],[0,"shipments"],[1,"id"],[0,"assign"]],
    types: placeholder as Registry['shipments.shipments.assign']['types'],
  },
  'shipments.shipments.start': {
    methods: ["POST"],
    pattern: '/api/v1/organizations/:organizationId/shipments/:id/start',
    tokens: [[0,"api"],[0,"v1"],[0,"organizations"],[1,"organizationId"],[0,"shipments"],[1,"id"],[0,"start"]],
    types: placeholder as Registry['shipments.shipments.start']['types'],
  },
  'shipments.shipments.deliver': {
    methods: ["POST"],
    pattern: '/api/v1/organizations/:organizationId/shipments/:id/deliver',
    tokens: [[0,"api"],[0,"v1"],[0,"organizations"],[1,"organizationId"],[0,"shipments"],[1,"id"],[0,"deliver"]],
    types: placeholder as Registry['shipments.shipments.deliver']['types'],
  },
} as const satisfies Record<string, AdonisEndpoint>

export { routes }

export const registry = {
  routes,
  $tree: {} as ApiDefinition,
}

declare module '@tuyau/core/types' {
  export interface UserRegistry {
    routes: typeof routes
    $tree: ApiDefinition
  }
}
