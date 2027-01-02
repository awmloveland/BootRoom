// Digital Asset Links: tells Android that our app may use this site's passkeys.
// The fingerprints are public. Never list Expo's shared debug key here: anyone can sign an app with it.

/** Our own signing key. Add Google Play's app signing key once Play has made it. */
const SIGNING_KEYS = [
  '21:9F:BA:01:BA:72:E0:87:99:15:94:F1:49:F3:1A:73:C8:24:DD:BD:07:FF:0E:FB:D6:87:11:D1:F5:31:7D:8E',
]

export const dynamic = 'force-static'

export function GET() {
  return Response.json([
    {
      relation: ['delegate_permission/common.handle_all_urls', 'delegate_permission/common.get_login_creds'],
      target: {
        namespace: 'android_app',
        package_name: 'com.inactra.craftfootball',
        sha256_cert_fingerprints: SIGNING_KEYS,
      },
    },
  ])
}
