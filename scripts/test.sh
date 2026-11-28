#!/bin/bash
# Usage (from Windows): wsl -d Ubuntu -- bash scripts/test.sh   (run scripts/build.sh first)
source "$(dirname "$0")/wsl-env.sh"
cargo test -p poolx --test test_poolx 2>&1 | grep -vE '^\s+(Compiling|Downloaded|Downloading|Checking) ' | tail -n 80
exit ${PIPESTATUS[0]}
