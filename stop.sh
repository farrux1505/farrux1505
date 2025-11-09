#!/bin/bash

# MediaMTX Video Wall System - Stop Script

echo "====================================="
echo "Stopping MediaMTX Video Wall System"
echo "====================================="
echo ""

# Stop services
docker-compose down

echo ""
echo "System stopped successfully!"
echo ""
echo "To start again: ./start.sh"
echo "To remove all data: docker-compose down -v"
echo ""
