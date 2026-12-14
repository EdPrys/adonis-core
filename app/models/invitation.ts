import type { Role } from '#config/access'
import { InvitationSchema } from '#database/schema'

export default class Invitation extends InvitationSchema {
  declare role: Role
}
