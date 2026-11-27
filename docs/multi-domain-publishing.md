# Spartan Capital multi-domain publishing

This workspace is the single source of truth for the three public sites:

| Public hostname | Frontend in this workspace |
| --- | --- |
| `spartancapital.com.au` and `www.spartancapital.com.au` | `artifacts/investors` |
| `investments.spartancapital.com.au` | `artifacts/investors` |
| `etherealai.spartancapital.com.au` | `artifacts/ethereal-ai` |
| `etherealai.com.au` (if retained) | `artifacts/ethereal-ai` |
| `vtnamsports.spartancapital.com.au` | `artifacts/spartan-capital` |

The production service builds all three frontends and the gateway selects the
correct build from the request hostname. Publishing this workspace therefore
updates every site in one deployment.

## Cut over a domain

1. Publish this workspace and wait for the production build and health check to
   succeed.
2. Open **Publishing → Domains** for this workspace and add each hostname in the
   table above that you intend to keep.
3. Replit will display the required DNS records for each hostname. Add those
   exact records at the DNS provider. Do not copy records from an old Replit
   app: the target and verification value belong to this deployment.
4. Keep Replit's TXT verification record after the domain is verified; it may
   be needed for certificate renewal.
5. Wait until each domain shows as verified and HTTPS is active.
6. Check the homepage and one nested route on every hostname. Also confirm that
   forms and pitch-deck links still call `/api` successfully.

DNS changes can take time to propagate. Keep the old apps published until every
hostname resolves to this workspace and the checks above pass.

## Retire the standalone apps

After all domains have been verified on this workspace:

1. Remove the custom domains from the old Ethereal and investments Replit apps.
2. Confirm the same domains remain verified on this workspace and still show
   the correct site over HTTPS.
3. Unpublish the old standalone apps. Keep an archive/checkpoint temporarily if
   desired, but do not make further site edits there.
4. Make all future Ethereal, investments, and VTNAM changes in this workspace,
   then use this workspace's single Publish action.

## Rollback

If a hostname serves the wrong site or fails after cutover, point its DNS back
to the previous app while investigating. Do not delete the old app until the
new routing has been verified. The gateway's default site is VTNAM, so an
unrecognised hostname showing VTNAM usually means the hostname is missing from
the gateway rules or its environment overrides.