import { Router, Request, Response } from 'express';
import spec from '../openapi/spec.json';

const router = Router();

/**
 * Serve the raw OpenAPI 3.0.3 JSON spec.
 */
router.get('/json', (_req: Request, res: Response) => {
  res.json(spec);
});

/**
 * Serve a minimal Swagger UI page that loads the spec from /api-docs/json.
 * Uses the Swagger UI CDN bundle — no npm dependency needed.
 */
router.get('/', (_req: Request, res: Response) => {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Minishift API Docs</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css" />
  <style>
    html { box-sizing: border-box; overflow-y: scroll; }
    *, *:before, *:after { box-sizing: inherit; }
    body { margin: 0; background: #fafaf8; }
    .topbar { display: none; }
  </style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js" crossorigin></script>
  <script>
    SwaggerUIBundle({
      url: '/api-docs/json',
      dom_id: '#swagger-ui',
      deepLinking: true,
      presets: [SwaggerUIBundle.presets.apis, SwaggerUIBundle.SwaggerUIStandalonePreset],
      layout: 'BaseLayout',
    });
  </script>
</body>
</html>`;
  res.type('html').send(html);
});

export default router;
