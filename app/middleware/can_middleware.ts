import type { Permission } from '#config/access'
import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import type { NextFn } from '@adonisjs/core/types/http'

/** Usage after middleware.organization(): .use(middleware.can('members.manage')) */
export default class CanMiddleware {
  async handle(ctx: HttpContext, next: NextFn, permission: Permission) {
    if (!ctx.membership.can(permission)) {
      throw new Exception('You do not have permission for this action', {
        status: 403,
        code: 'E_FORBIDDEN',
      })
    }
    return next()
  }
}
