#!/bin/bash

# MediaMTX Video Wall System - Quick Start Script

echo "====================================="
echo "MediaMTX Video Wall System"
echo "====================================="
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "Error: Docker is not installed!"
    echo "Please install Docker first: https://docs.docker.com/get-docker/"
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "Error: Docker Compose is not installed!"
    echo "Please install Docker Compose first: https://docs.docker.com/compose/install/"
    exit 1
fi

echo "Starting MediaMTX Video Wall System..."
echo ""

# Start services
docker-compose up -d

# Wait for services to start
echo "Waiting for services to start..."
sleep 10

# Check status
echo ""
echo "Checking service status..."
docker-compose ps

echo ""
echo "====================================="
echo "System started successfully!"
echo "====================================="
echo ""
echo "Access the web interface:"
echo "  - Video Wall: http://localhost"
echo "  - Cameras: http://localhost/pages/cameras.html"
echo "  - Recordings: http://localhost/pages/recordings.html"
echo "  - Settings: http://localhost/pages/settings.html"
echo ""
echo "API endpoint: http://localhost:3000/api"
echo ""
echo "To view logs: docker-compose logs -f"
echo "To stop system: docker-compose down"
echo ""
