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
- [in-progress] Convert rib tool engrave text to path outlines (Ponoko DFM requirement)
- [auto] Strip guide + specs layers from laser-export SVG
- [needs-input] Choose domain name and purchase
- [needs-input] Disable email confirmation in Supabase OR buy domain and verify in Resend (signup is broken for new users)
- [needs-input] Stripe integration + freemium entitlement gating
- [blocked] Capacitor iOS/Android setup (blocked on domain)
- [blocked] App Store / Play Store submissions (blocked on Capacitor)
- [blocked] RevenueCat native billing (blocked on Stripe + app stores)
