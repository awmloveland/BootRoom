// Universal links: tells iOS which pages open in the app when it is installed.
// webcredentials lets the app log in with Face ID using a passkey saved for this site.
// Served from a route so it goes out as JSON, which the file has no extension to say.

const APP_ID = 'V3D4KAUCT8.com.inactra.craftfootball'

/** Web-only addresses. Everything else has a matching screen in the app. */
const WEB_ONLY = ['/', '/api/*', '/auth/*', '/new/*', '/privacy', '/support', '/sitemap.xml', '/robots.txt']

export const dynamic = 'force-static'

export function GET() {
  return Response.json({
    applinks: {
      details: [
        {
          appIDs: [APP_ID],
          components: [...WEB_ONLY.map((path) => ({ '/': path, exclude: true })), { '/': '/*' }],
        },
      ],
    },
    webcredentials: { apps: [APP_ID] },
  })
}
