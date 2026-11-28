#!/bin/bash
# Source this inside WSL to get the Solana/Anchor toolchain (and nvm's Node) on PATH.
export PATH="$HOME/.cargo/bin:$HOME/.avm/bin:$HOME/.local/share/solana/install/active_release/bin:$HOME/.local/bin:$PATH"
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
cd /mnt/c/Users/Windows/Documents/agent/poolX
