import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'

const ShipmentsController = () => import('#domains/logistics/shipments_controller')

/**
 * assign, start and deliver have no can() here: the workflow engine checks the permission of each transition.
 */
router
  .group(() => {
    router.get('/', [ShipmentsController, 'index'])
    router.post('/', [ShipmentsController, 'store']).use(middleware.can('shipments.create'))
    router.get(':id', [ShipmentsController, 'show'])
    router.post(':id/assign', [ShipmentsController, 'assign'])
    router.post(':id/start', [ShipmentsController, 'start'])
    router.post(':id/deliver', [ShipmentsController, 'deliver'])
  })
  .prefix('/api/v1/organizations/:organizationId/shipments')
  .as('shipments')
  .use([middleware.auth(), middleware.organization(), middleware.can('shipments.read')])
