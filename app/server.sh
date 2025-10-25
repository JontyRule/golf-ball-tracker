#!/bin/bash

# Simple server script for Golf Ball Tracker PWA

echo "================================"
echo "  Golf Ball Tracker PWA Server"
echo "================================"
echo ""

# Get local IP address
if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    IP=$(ifconfig | grep "inet " | grep -v 127.0.0.1 | awk '{print $2}' | head -n 1)
else
    # Linux
    IP=$(hostname -I | awk '{print $1}')
fi

PORT=8000

echo "Starting server on port $PORT..."
echo ""
echo "Access locally:"
echo "  http://localhost:$PORT"
echo ""
echo "Access from phone (same WiFi):"
echo "  http://$IP:$PORT"
echo ""
echo "================================"
echo ""
echo "To install as app on your phone:"
echo "  1. Open the URL in your phone's browser"
echo "  2. iOS Safari: Share → Add to Home Screen"
echo "  3. Android Chrome: Menu (⋮) → Add to Home Screen"
echo ""
echo "Press Ctrl+C to stop server"
echo "================================"
echo ""

# Start Python HTTP server
python3 -m http.server $PORT
