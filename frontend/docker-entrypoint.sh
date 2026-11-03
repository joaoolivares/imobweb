#!/bin/sh
# NEXT_PUBLIC_* values are inlined at build time. The image is built with placeholders,
# and they are replaced here with the real runtime environment values on every start.
set -e

replace_placeholder() {
  name="$1"
  value="$(printenv "$name" || true)"
  if [ -z "$value" ] || [ "$value" = "__${name}__" ]; then
    echo "WARNING: $name is not set in the service environment; falling back to an empty value." >&2
    value=""
  fi
  echo "$name=$value"
  escaped="$(printf '%s' "$value" | sed 's/[&|\\]/\\&/g')"
  files="$(grep -rl "__${name}__" .next 2>/dev/null || true)"
  [ -z "$files" ] && return 0
  echo "$files" | xargs sed -i "s|__${name}__|${escaped}|g"
}

replace_placeholder NEXT_PUBLIC_API_BASE_URL
replace_placeholder NEXT_PUBLIC_BFF_BASE_URL

exec npm run start -- --hostname 0.0.0.0 --port "${PORT:-3000}"
