#!/bin/sh
set -e

# Apply database migrations
echo "Applying database migrations..."
if prisma migrate deploy; then
  echo "Migrations applied successfully."
else
  echo "ERROR: Migrations failed. Check the output above."
fi

# Execute the main command
echo "Starting application..."
exec "$@"
