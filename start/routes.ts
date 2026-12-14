/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'
import { authThrottle, loginThrottle } from '#start/limiter'

/** Ids are postgres integers: anything longer is a 404 instead of a database error. */
const id = /^\d{1,9}$/
router.where('id', id)
router.where('organizationId', id)

router.get('/', () => {
  return { hello: 'world' }
})

router
  .group(() => {
    router
      .group(() => {
        router.post('signup', [controllers.NewAccount, 'store'])
        router.post('login', [controllers.AccessTokens, 'store']).use(loginThrottle)
        router.post('refresh', [controllers.RefreshTokens, 'store'])
      })
      .prefix('auth')
      .as('auth')
      .use(authThrottle)

    router
      .group(() => {
        router.get('profile', [controllers.Profile, 'show'])
        router.patch('profile', [controllers.Profile, 'update'])
        router.delete('profile', [controllers.Profile, 'destroy'])
        router.post('logout', [controllers.AccessTokens, 'destroy'])
      })
      .prefix('account')
      .as('profile')
      .use(middleware.auth())

    router
      .group(() => {
        router.get('organizations', [controllers.Organizations, 'index'])
        router.post('organizations', [controllers.Organizations, 'store'])
        router.post('invitations/accept', [controllers.Invitations, 'accept'])
      })
      .use(middleware.auth())

    /**
     * Everything that belongs to one organization. Routes of a domain package go into a group like this one.
     */
    router
      .group(() => {
        router.get('/', [controllers.Organizations, 'show'])
        router
          .patch('/', [controllers.Organizations, 'update'])
          .use(middleware.can('organization.update'))

        router
          .group(() => {
            router.get('users', [controllers.Users, 'index'])
            router.get('users/:id', [controllers.Users, 'show'])
          })
          .use(middleware.can('members.read'))

        router.get('members', [controllers.Members, 'index']).use(middleware.can('members.read'))
        router
          .group(() => {
            router.patch('members/:id', [controllers.Members, 'update'])
            router.delete('members/:id', [controllers.Members, 'destroy'])
            router.get('invitations', [controllers.Invitations, 'index'])
            router.post('invitations', [controllers.Invitations, 'store'])
            router.delete('invitations/:id', [controllers.Invitations, 'destroy'])
          })
          .use(middleware.can('members.manage'))

        router
          .get('activity', [controllers.ActivityLogs, 'index'])
          .use(middleware.can('activity.read'))
      })
      .prefix('organizations/:organizationId')
      .use([middleware.auth(), middleware.organization()])
  })
  .prefix('/api/v1')
