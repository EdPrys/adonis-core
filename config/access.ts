/**
 * Every permission the application knows. A domain package adds its own here, e.g. 'shipments.assign'.
 */
export const permissions = [
  'organization.update',
  'members.read',
  'members.manage',
  'activity.read',
] as const

export type Permission = (typeof permissions)[number]

/**
 * Role -> permissions. '*' means everything, including permissions added later.
 * A domain package adds roles here too, e.g. dispatcher or driver.
 */
export const roles = {
  owner: ['*'],
  admin: ['organization.update', 'members.read', 'members.manage', 'activity.read'],
  member: ['members.read'],
} satisfies Record<string, (Permission | '*')[]>

export type Role = keyof typeof roles

export const roleNames = Object.keys(roles) as Role[]
