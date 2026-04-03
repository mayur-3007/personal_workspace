#!/usr/bin/env bash
set -e

CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${CYAN}"
echo "  ███████╗███╗   ██╗██╗   ██╗███████╗██╗      ██████╗ ██╗    ██╗"
echo "  ██╔════╝████╗  ██║██║   ██║██╔════╝██║     ██╔═══██╗██║    ██║"
echo "  █████╗  ██╔██╗ ██║██║   ██║█████╗  ██║     ██║   ██║██║ █╗ ██║"
echo "  ██╔══╝  ██║╚██╗██║╚██╗ ██╔╝██╔══╝  ██║     ██║   ██║██║███╗██║"
echo "  ███████╗██║ ╚████║ ╚████╔╝ ██║     ███████╗╚██████╔╝╚███╔███╔╝"
echo "  ╚══════╝╚═╝  ╚═══╝  ╚═══╝  ╚═╝     ╚══════╝ ╚═════╝  ╚══╝╚══╝ "
echo -e "${NC}"
echo -e "${GREEN}  AI-Powered Multi-Environment Workspace${NC}"
echo ""

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

# ── Backend ──────────────────────────────────────────────────────────────────
echo -e "${CYAN}[1/4] Setting up Python backend...${NC}"
cd "$ROOT_DIR/backend"

if [ ! -d "venv" ]; then
  echo "  Creating virtual environment..."
  python3 -m venv venv
fi

source venv/bin/activate

echo "  Installing Python dependencies..."
pip install -q -r requirements.txt

if [ ! -f ".env" ]; then
  cp .env.example .env
  echo -e "${YELLOW}  ⚠  Created backend/.env from example."
  echo -e "     Please set GROQ_API_KEY in backend/.env before using AI features.${NC}"
fi

# ── Frontend ─────────────────────────────────────────────────────────────────
echo -e "${CYAN}[2/4] Setting up Node.js frontend...${NC}"
cd "$ROOT_DIR/frontend"

if [ ! -d "node_modules" ]; then
  echo "  Installing npm packages (first run may take a minute)..."
  npm install --silent
fi

# ── Start both servers ────────────────────────────────────────────────────────
echo -e "${CYAN}[3/4] Starting servers...${NC}"

cd "$ROOT_DIR/backend"
source venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!
echo -e "${GREEN}  ✓ Backend started (PID $BACKEND_PID) → http://localhost:8000${NC}"
echo -e "    API docs: http://localhost:8000/docs"

sleep 2

cd "$ROOT_DIR/frontend"
npm run dev &
FRONTEND_PID=$!
echo -e "${GREEN}  ✓ Frontend started (PID $FRONTEND_PID) → http://localhost:5173${NC}"

echo ""
echo -e "${GREEN}[4/4] EnvFlow is running!${NC}"
echo ""
echo -e "  Frontend  →  ${CYAN}http://localhost:5173${NC}"
echo -e "  Backend   →  ${CYAN}http://localhost:8000${NC}"
echo -e "  API Docs  →  ${CYAN}http://localhost:8000/docs${NC}"
echo ""
echo -e "${YELLOW}  Press Ctrl+C to stop all servers${NC}"

trap "echo ''; echo 'Stopping...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM

wait
