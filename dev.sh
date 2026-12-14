#!/usr/bin/env bash

set -Eeuo pipefail

# CareerPilot AI project root
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"

BACKEND_PID=""
FRONTEND_PID=""

# Stop both services when the script exits.
cleanup() {
    echo ""
    echo "Stopping CareerPilot AI..."

    if [[ -n "$BACKEND_PID" ]]; then
        kill "$BACKEND_PID" 2>/dev/null || true
    fi

    if [[ -n "$FRONTEND_PID" ]]; then
        kill "$FRONTEND_PID" 2>/dev/null || true
    fi

    wait 2>/dev/null || true
    echo "CareerPilot AI stopped."
}

trap cleanup EXIT INT TERM

# Check project folders.
if [[ ! -d "$BACKEND_DIR" || ! -d "$FRONTEND_DIR" ]]; then
    echo "Error: backend or frontend folder not found."
    exit 1
fi

# Check frontend dependencies.
if [[ ! -d "$FRONTEND_DIR/node_modules" ]]; then
    echo "Frontend dependencies are missing."
    echo "Run: cd frontend && npm install"
    exit 1
fi

echo "======================================"
echo "       CAREERPILOT AI STARTING"
echo "======================================"

# Start backend.
echo "Starting FastAPI backend..."

if [[ -f "$ROOT_DIR/.env" ]]; then
    (
        cd "$BACKEND_DIR"
        python -m uvicorn app.main:app \
            --host 0.0.0.0 \
            --port 8000 \
            --reload \
            --env-file "$ROOT_DIR/.env"
    ) &

else
    (
        cd "$BACKEND_DIR"
        python -m uvicorn app.main:app \
            --host 0.0.0.0 \
            --port 8000 \
            --reload
    ) &
fi

BACKEND_PID=$!

# Start frontend.
echo "Starting React frontend..."

(
    cd "$FRONTEND_DIR"
    npm run dev -- --host 0.0.0.0
) &

FRONTEND_PID=$!

echo ""
echo "======================================"
echo "       SERVICES STARTED"
echo "======================================"
echo "Backend:  http://localhost:8000"
echo "API Docs: http://localhost:8000/docs"
echo "Frontend: http://localhost:5173"
echo ""
echo "Press Ctrl + C to stop both services."
echo "======================================"

# If either process exits, stop the other too.
wait -n "$BACKEND_PID" "$FRONTEND_PID"