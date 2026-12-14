import Membership from '#models/membership'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

/**
 * Resolves :organizationId into the current user's membership and puts it on the context.
 * A stranger gets 404, the same as for an organization that does not exist.
 */
export default class OrganizationMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    ctx.membership = await Membership.query()
      .where({
        organizationId: ctx.params.organizationId,
        userId: ctx.auth.getUserOrFail().id,
      })
      .preload('organization')
      .firstOrFail()

    return next()
  }
}

declare module '@adonisjs/core/http' {
  export interface HttpContext {
    /** Set only on routes behind middleware.organization() */
    membership: Membership
  }
}
