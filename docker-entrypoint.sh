#!/bin/sh
set -e

echo "🚀 Starting Manita application..."

# Wait for MySQL to be ready
echo "⏳ Waiting for MySQL to be ready..."
max_attempts=30
attempt=1
while [ $attempt -le $max_attempts ]; do
  if nc -z mysql 3306 2>/dev/null; then
    echo "✅ MySQL is ready!"
    break
  fi
  echo "⏳ Attempt $attempt/$max_attempts: MySQL not ready yet, waiting..."
  sleep 1
  attempt=$((attempt + 1))
done

if [ $attempt -gt $max_attempts ]; then
  echo "❌ MySQL failed to start after $max_attempts attempts"
  exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
pnpm install --frozen-lockfile

# Run database migrations
echo "🗄️  Running database migrations..."
pnpm exec drizzle-kit migrate

# Build application
echo "🔨 Building application..."
pnpm build

# Start application
echo "🌐 Starting server..."
exec pnpm start
