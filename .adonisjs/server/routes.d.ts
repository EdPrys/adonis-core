import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'auth.new_account.store': { paramsTuple?: []; params?: {} }
    'auth.access_tokens.store': { paramsTuple?: []; params?: {} }
    'auth.refresh_tokens.store': { paramsTuple?: []; params?: {} }
    'profile.profile.show': { paramsTuple?: []; params?: {} }
    'profile.profile.update': { paramsTuple?: []; params?: {} }
    'profile.profile.destroy': { paramsTuple?: []; params?: {} }
    'profile.access_tokens.destroy': { paramsTuple?: []; params?: {} }
    'organizations.index': { paramsTuple?: []; params?: {} }
    'organizations.store': { paramsTuple?: []; params?: {} }
    'invitations.accept': { paramsTuple?: []; params?: {} }
    'organizations.show': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'organizations.update': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'users.index': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'users.show': { paramsTuple: [ParamValue,ParamValue]; params: {'organizationId': ParamValue,'id': ParamValue} }
    'members.index': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'members.update': { paramsTuple: [ParamValue,ParamValue]; params: {'organizationId': ParamValue,'id': ParamValue} }
    'members.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'organizationId': ParamValue,'id': ParamValue} }
    'invitations.index': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'invitations.store': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'invitations.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'organizationId': ParamValue,'id': ParamValue} }
    'activity_logs.index': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'shipments.shipments.index': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'shipments.shipments.store': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'shipments.shipments.show': { paramsTuple: [ParamValue,ParamValue]; params: {'organizationId': ParamValue,'id': ParamValue} }
    'shipments.shipments.assign': { paramsTuple: [ParamValue,ParamValue]; params: {'organizationId': ParamValue,'id': ParamValue} }
    'shipments.shipments.start': { paramsTuple: [ParamValue,ParamValue]; params: {'organizationId': ParamValue,'id': ParamValue} }
    'shipments.shipments.deliver': { paramsTuple: [ParamValue,ParamValue]; params: {'organizationId': ParamValue,'id': ParamValue} }
  }
  GET: {
    'profile.profile.show': { paramsTuple?: []; params?: {} }
    'organizations.index': { paramsTuple?: []; params?: {} }
    'organizations.show': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'users.index': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'users.show': { paramsTuple: [ParamValue,ParamValue]; params: {'organizationId': ParamValue,'id': ParamValue} }
    'members.index': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'invitations.index': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'activity_logs.index': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'shipments.shipments.index': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'shipments.shipments.show': { paramsTuple: [ParamValue,ParamValue]; params: {'organizationId': ParamValue,'id': ParamValue} }
  }
  HEAD: {
    'profile.profile.show': { paramsTuple?: []; params?: {} }
    'organizations.index': { paramsTuple?: []; params?: {} }
    'organizations.show': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'users.index': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'users.show': { paramsTuple: [ParamValue,ParamValue]; params: {'organizationId': ParamValue,'id': ParamValue} }
    'members.index': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'invitations.index': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'activity_logs.index': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'shipments.shipments.index': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'shipments.shipments.show': { paramsTuple: [ParamValue,ParamValue]; params: {'organizationId': ParamValue,'id': ParamValue} }
  }
  POST: {
    'auth.new_account.store': { paramsTuple?: []; params?: {} }
    'auth.access_tokens.store': { paramsTuple?: []; params?: {} }
    'auth.refresh_tokens.store': { paramsTuple?: []; params?: {} }
    'profile.access_tokens.destroy': { paramsTuple?: []; params?: {} }
    'organizations.store': { paramsTuple?: []; params?: {} }
    'invitations.accept': { paramsTuple?: []; params?: {} }
    'invitations.store': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'shipments.shipments.store': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'shipments.shipments.assign': { paramsTuple: [ParamValue,ParamValue]; params: {'organizationId': ParamValue,'id': ParamValue} }
    'shipments.shipments.start': { paramsTuple: [ParamValue,ParamValue]; params: {'organizationId': ParamValue,'id': ParamValue} }
    'shipments.shipments.deliver': { paramsTuple: [ParamValue,ParamValue]; params: {'organizationId': ParamValue,'id': ParamValue} }
  }
  PATCH: {
    'profile.profile.update': { paramsTuple?: []; params?: {} }
    'organizations.update': { paramsTuple: [ParamValue]; params: {'organizationId': ParamValue} }
    'members.update': { paramsTuple: [ParamValue,ParamValue]; params: {'organizationId': ParamValue,'id': ParamValue} }
  }
  DELETE: {
    'profile.profile.destroy': { paramsTuple?: []; params?: {} }
    'members.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'organizationId': ParamValue,'id': ParamValue} }
    'invitations.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'organizationId': ParamValue,'id': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}