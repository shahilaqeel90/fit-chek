#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/frontend"
[ -d node_modules ] || npm install
npm run build
cd ../backend
[ -d node_modules ] || npm install
[ -f .env ] || cp .env.example .env
echo "Starting FitTrack at http://localhost:5000 (keep this terminal open)"
npm start
