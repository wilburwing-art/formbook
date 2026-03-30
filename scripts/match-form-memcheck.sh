#!/usr/bin/env bash
# Memory-gated wrapper for match-form-step-node.ts.
# No Chromium, no dev server — runs the reducer and SVG renderer in Node.
set -euo pipefail

# macOS-aware memory check: free + purgeable + inactive pages (vm_stat).
# os.freemem() only reports "free" and misses reclaimable pages entirely.
# Inactive pages are file-backed and reclaimable on demand by macOS.
PAGE_SIZE=$(vm_stat | head -1 | grep -o '[0-9]*')
eval "$(vm_stat | awk -v ps="$PAGE_SIZE" '
  /Pages free/      { gsub(/\./,"",$NF); free=$NF }
  /Pages purgeable/ { gsub(/\./,"",$NF); purg=$NF }
  /Pages inactive/  { gsub(/\./,"",$NF); inact=$NF }
  /Pages occupied by compressor/ { gsub(/\./,"",$NF); comp=$NF }
  END { printf "AVAIL_MB=%d\nCOMP_MB=%d\n", (free + purg + inact) * ps / 1024 / 1024, comp * ps / 1024 / 1024 }
')"

# Require 1 GB available (lowered from 2 GB — no Chromium, footprint is ~200 MB).
if [ "$AVAIL_MB" -lt 1024 ]; then
  echo '{"ok":false,"error":"LOW_MEMORY","message":"Only '"$AVAIL_MB"' MB available (free+purgeable+inactive). Need 1024+ MB. Close other apps."}'
  exit 0
fi
# Compressor occupancy above 4 GB means the system has been under heavy pressure.
# (With the Node-only renderer at ~15 MB, this is rarely the bottleneck.)
if [ "$COMP_MB" -gt 4096 ]; then
  echo '{"ok":false,"error":"LOW_MEMORY","message":"Compressor using '"$COMP_MB"' MB — system under heavy memory pressure. Close other apps."}'
  exit 0
fi

NODE_OPTIONS="--max-old-space-size=512" exec npx tsx scripts/match-form-step-node.ts "$@"
