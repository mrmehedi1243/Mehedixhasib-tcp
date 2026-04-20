#!/bin/bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

export TCP_FLASK_PORT=${TCP_FLASK_PORT:-5001}

.pythonlibs/bin/python flask_server.py &
FLASK_PID=$!

echo "Flask server started on port $TCP_FLASK_PORT (PID: $FLASK_PID)"

wait $FLASK_PID
