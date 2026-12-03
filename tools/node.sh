#!/bin/sh
# Corre um script .mjs com o Node do Windows (o WSL não tem node). Uso: tools/node.sh tools/x.mjs [args]
NODE="${NODE:-/mnt/c/Program Files/nodejs/node.exe}"
s="$1"; shift
exec "$NODE" "$(wslpath -w "$s")" "$@"
