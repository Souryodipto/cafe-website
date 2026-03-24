#!/bin/bash
set -e

echo "╔══════════════════════════════════════════════════╗"
echo "║   QR Dine — Restaurant Platform Setup Script     ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""

PROJ_DIR="$(cd "$(dirname "$0")" && pwd)"

# Install server dependencies
echo "📦 Installing server dependencies..."
cd "$PROJ_DIR/server"
npm install
echo "✅ Server dependencies installed"
echo ""

# Install client dependencies
echo "📦 Installing client dependencies..."
cd "$PROJ_DIR/client"
npm install
echo "✅ Client dependencies installed"
echo ""

# Check if MongoDB is running
echo "🔍 Checking MongoDB..."
if command -v mongod &> /dev/null; then
    if pgrep -x "mongod" > /dev/null; then
        echo "✅ MongoDB is running"
    else
        echo "⚠️  MongoDB is not running. Starting it..."
        mongod --fork --logpath /tmp/mongod.log --dbpath /tmp/mongodb-data 2>/dev/null || echo "⚠️  Could not auto-start MongoDB. Please start it manually."
    fi
else
    echo "⚠️  MongoDB not found. Please install and start MongoDB."
    echo "   Install: brew install mongodb-community"
    echo "   Start:   brew services start mongodb-community"
fi
echo ""

# Seed database
echo "🌱 Seeding database with sample data..."
cd "$PROJ_DIR/server"
node seed.js
echo ""

echo "╔══════════════════════════════════════════════════╗"
echo "║               Setup Complete! 🎉                ║"
echo "╠══════════════════════════════════════════════════╣"
echo "║                                                  ║"
echo "║  To start the platform:                          ║"
echo "║                                                  ║"
echo "║  Terminal 1 (Server):                            ║"
echo "║    cd server && npm run dev                      ║"
echo "║                                                  ║"
echo "║  Terminal 2 (Client):                            ║"
echo "║    cd client && npm run dev                      ║"
echo "║                                                  ║"
echo "║  URLs:                                           ║"
echo "║    Frontend:  http://localhost:5173               ║"
echo "║    Backend:   http://localhost:5000               ║"
echo "║                                                  ║"
echo "║  Login Credentials:                              ║"
echo "║    Super Admin:                                  ║"
echo "║      Email: admin@platform.com                   ║"
echo "║      Pass:  Admin@123456                         ║"
echo "║                                                  ║"
echo "║    Restaurant:                                   ║"
echo "║      Email: brewhouse@test.com                   ║"
echo "║      Pass:  Restaurant@123                       ║"
echo "║                                                  ║"
echo "╚══════════════════════════════════════════════════╝"
