# Karan license website

## Deploy to Vercel

1. Upload the contents of this project to a private Git repository and import that repository into Vercel.
2. Choose Other as the framework preset. The included vercel.json sets the build command to npm run build and output directory to public. Use Node.js 22.
3. In project Settings → Environment Variables, add KARAN_PURCHASE_CODE with the shared purchase code you selected.
4. Add KARAN_PRIVATE_KEY_BASE64 with the Base64-encoded contents of the existing owner/private/issuer.pk8 file. This must match the issuer used by the Karan client. From this project on your Windows PC, run powershell -NoProfile -File scripts/copy-signing-key.ps1, then paste the clipboard into the Vercel variable. Mark it sensitive when available. Never prefix this variable with NEXT_PUBLIC_ or VITE_. Clear the clipboard afterward.
5. Set these variables for Production. Add them to Preview only if you want preview deployments to issue real keys.
6. Deploy, or redeploy after changing variables. The site returns a clear service-unavailable message until both values are configured.
7. Open your deployed site, redeem a code using the activation ID from Karan, and paste the resulting key into the client.

The signing key is not included in this project or the ZIP. Do not upload your Desktop owner folder, license generator or private keys. The public verification key in api/karan-issuer.pub is intentionally public.

## What this release does

- Downloads the bundled Karan 2.1.7 client for Minecraft 26.2.
- Issues a signed KARAN2 key lasting 30 days from generation.
- Validates the shared purchase code on the server.
- Uses the 32-character activation ID, rather than a Minecraft username.
- Includes copy/save controls, setup instructions, error handling and FAQ.
- Fails closed if the signing key does not match the client.
- Cashfree checkout is configured for a one-time ₹499 payment. Orders are verified server-side before a license is issued. No recurring subscription or card storage is included.

The shared code is reusable. Anyone who knows it can request keys for multiple IDs and generate a later expiry again. There is no purchase ledger, one-time redemption, durable rate limiter or refund/revocation system for the shared purchase code. Paid orders are bound to an activation ID and a browser-held claim secret. The license expiry is fixed from the Cashfree order creation time, so rechecking a paid order cannot extend the license. Rotating KARAN_PURCHASE_CODE stops use of the old code but does not invalidate already-issued offline licenses. For a paid checkout later, issue keys only after server-side verification of a completed payment and store redemption/payment records.

Vercel's request logs and platform protections still apply. Application responses do not include private signing material and license responses use Cache-Control no-store. The application does not write request fields into a database or console.

## Local preview and checks

Run npm run dev and open http://127.0.0.1:4173. Redemption requires the same two environment variables in the process environment. Without them, the page works and redemption reports service unavailable.

Run npm run build to generate the downloadable checksum.
Run npm test with KARAN_PRIVATE_KEY_BASE64 set to the existing signing key. Tests exercise signatures, duration, request validation and rejection paths. Tests do not launch Minecraft.

## Updating the client

Replace the JAR in public/downloads, update the download link and version text in public/index.html, and update scripts/build.mjs to the same filename. Preserve the public issuer key while using the same private signing key. Rebuild and redeploy.

Documentation used for deployment structure
https://vercel.com/docs/functions/runtimes/node-js
https://vercel.com/docs/environment-variables

The site is an original Karan design with a product, features, guide and FAQ structure inspired by the supplied reference. Cipher assets and branding are not included.

## Verification for this handoff
Server-side signing and input/error tests passed. A local browser generated and displayed a 30-day key. The embedded browser blocked clipboard access and the manual-copy fallback appeared. Desktop layout was inspected. Vercel deployment and real payment processing were not performed. The download is Karan 2.1.7, which adds three information HUDs. Minecraft was not launched, and the reported Mace gameplay failures and server rejection remain unresolved.


## Cashfree payments

Configure CASHFREE_CLIENT_ID and CASHFREE_CLIENT_SECRET in Vercel project Environment Variables using your Cashfree merchant account credentials. Set CASHFREE_ENV to sandbox while testing with Cashfree sandbox credentials. Switch to production only after your Cashfree account and domain are approved and you have tested checkout in sandbox. Redeploy after any variable change. Do not put these values into GitHub.

The checkout creates a ₹499 INR order through Cashfree. Cashfree collects the payment. On return, this site calls Cashfree's Get Order API from the server. Only a PAID order for ₹499 INR, the original activation ID and the browser's claim secret receives a license. The license expires 30 days after the order was created. The browser retains the claim secret in sessionStorage until the key is delivered. If that browser session is lost after payment, use the Cashfree order ID to resolve the customer manually. The site does not have an automated recovery or refund workflow.

The existing purchase-code redemption remains available. It requires KARAN_PURCHASE_CODE and the existing issuer private key. Anyone who knows that shared code can issue keys repeatedly, so rotate or disable it when broad distribution is no longer intended.

Cashfree integration API and checkout references
https://www.cashfree.com/devstudio/preview/pg/web/checkout
https://www.postman.com/cashfreedevelopers/cashfree-apis-v2025-01-01/request/39jbmjg/get-order
