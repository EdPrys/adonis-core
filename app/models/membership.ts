import User from '#models/user'
import Organization from '#models/organization'
import { belongsTo } from '@adonisjs/lucid/orm'
import { MembershipSchema } from '#database/schema'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { roles, type Permission, type Role } from '#config/access'

export default class Membership extends MembershipSchema {
  declare role: Role

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>

  @belongsTo(() => Organization)
  declare organization: BelongsTo<typeof Organization>

  can(permission: Permission | '*'): boolean {
    const granted: readonly string[] = roles[this.role] ?? []
    return granted.includes('*') || granted.includes(permission)
  }

  /** Nobody can give, change or take away a role that is stronger than their own. */
  canGrant(role: Role): boolean {
    return roles[role].every((permission) => this.can(permission))
  }
}
