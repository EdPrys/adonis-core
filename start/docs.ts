import { join } from 'node:path'
import { createRequire } from 'node:module'
import app from '@adonisjs/core/services/app'
import { buildDocument } from '#openapi/document'
import router from '@adonisjs/core/services/router'

/**
 * Swagger UI on /docs. Its files come from node_modules, not from a CDN.
 * Not available in production: the docs list every endpoint and permission.
 */
if (!app.inProduction) {
  const assetsDir: string = createRequire(import.meta.url)('swagger-ui-dist').getAbsoluteFSPath()

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>adonis-core API</title>
    <link rel="icon" href="/docs/assets/favicon-32x32.png" />
    <link rel="stylesheet" href="/docs/assets/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="/docs/assets/swagger-ui-bundle.js"></script>
    <script>
      SwaggerUIBundle({
        url: '/docs/openapi.json',
        dom_id: '#swagger-ui',
        deepLinking: true,
        persistAuthorization: true,
      })
    </script>
  </body>
</html>`

  router.get('/docs', ({ response }) => response.type('html').send(html))
  router.get('/docs/openapi.json', () => buildDocument())
  router
    .get('/docs/assets/:file', ({ params, response }) =>
      response.download(join(assetsDir, params.file))
    )
    .where('file', /^(swagger-ui\.css|swagger-ui-bundle\.js|favicon-32x32\.png)$/)
}
