#!/bin/bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKSPACE_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"
cd "$SCRIPT_DIR"

PYTHON_BIN="$WORKSPACE_ROOT/.pythonlibs/bin/python3"

if [ ! -f "$PYTHON_BIN" ]; then
    PYTHON_BIN="/nix/store/flbj8bq2vznkcwss7sm0ky8rd0k6kar7-python-wrapped-0.1.0/bin/python3"
fi

export TCP_FLASK_PORT=${TCP_FLASK_PORT:-5001}

echo "[Flask] Starting server on port $TCP_FLASK_PORT..."
"$PYTHON_BIN" flask_server.py
