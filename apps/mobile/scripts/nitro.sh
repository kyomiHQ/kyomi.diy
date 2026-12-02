#!/bin/sh
set -eu
bun run prepare:source
exec bunx --no-install nitro-ui "$@"
