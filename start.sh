#!/usr/bin/env bash
set -e

echo "============================================================"
echo "  Event Management Portal - Starting Full Stack Server"
echo "============================================================"

if [ ! -f "backend/.env" ]; then
  echo "Creating backend/.env from .env.example..."
  cp backend/.env.example backend/.env
fi

if [ ! -d "backend/node_modules" ]; then
  echo "Installing backend dependencies..."
  npm install --prefix backend
fi

if [ ! -d "frontend/node_modules" ]; then
  echo "Installing frontend dependencies..."
  npm install --prefix frontend
fi

echo "Generating Prisma Client..."
npx --prefix backend prisma generate --schema backend/prisma/schema.prisma

if [ ! -d "frontend/dist" ]; then
  echo "Building React frontend..."
  npm run build --prefix frontend
fi

echo ""
echo "Server starting at http://localhost:5000"
echo "Demo Admin:  admin / Admin@123"
echo "Demo User A: usera / User@123"
echo ""
npm start --prefix backend
