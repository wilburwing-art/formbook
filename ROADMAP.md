# Roadmap

Tasks in priority order. The daily agent picks the top `[auto]` task that isn't `[in-progress]`.

## Rules for the agent
- Only pick ONE task per run
- Create a feature branch and open a PR
- Mark the task `[in-progress]` in your PR
- Do not touch `[blocked]` or `[needs-input]` tasks
- If you get stuck, mark it `[needs-input]` and explain why in the PR

## Queue

- [done] Swap rib tool SVG colors: blue=cut, red=engrave (Ponoko convention)
- [done] Convert rib tool engrave text to path outlines (Ponoko DFM requirement)
- [done] Strip guide + specs layers from laser-export SVG
- [done] Glazy deep link integration — direct recipe links + "find on Glazy" search links
- [done] Batch/production mode — throw sheet with piece count, throwing dims, total clay
- [done] Pricing calculator — clay cost, firing cost, labor, retail multiplier suggestions
- [done] STL export — revolve profile to triangle mesh for 3D printing
- [needs-input] Enable Google OAuth in Supabase — needs Google Cloud Console OAuth credential (client ID + secret), set redirect URI to Supabase callback
- [needs-input] Enable Apple OAuth in Supabase — needs Apple Developer account, Services ID, key file
- [needs-input] Choose domain name and purchase
- [needs-input] Disable email confirmation in Supabase OR buy domain and verify in Resend (signup is broken for new users)
- [needs-input] "Order this rib" button — partner with Ponoko or SendCutSend for one-click rib ordering (need API account + referral agreement)
- [needs-input] Glazy API import — search and import recipes from within Formbook (need Glazy API access approval)
- [needs-input] Stripe integration + freemium entitlement gating
- [needs-input] Instructor mode — sharable assignment templates with locked parameters
- [in-progress] Studio affiliation (v1) — string field on profile, filterable in feed. Potters type their studio name, matching names group together. Validates demand before building studio entity.
- [needs-input] Studio entity (v2) — first-class studio pages with member list, shared glaze shelf (default clay/glaze options from studio inventory), kiln info. Blocked on v1 adoption signal.
- [blocked] Capacitor iOS/Android setup (blocked on domain)
- [blocked] App Store / Play Store submissions (blocked on Capacitor)
- [blocked] RevenueCat native billing (blocked on Stripe + app stores)
