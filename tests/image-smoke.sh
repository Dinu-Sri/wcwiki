#!/bin/sh
# Start the image like production, with empty volumes, then check that it is
# healthy and that the app user can back up and restore. Usage: sh tests/image-smoke.sh <image>
set -eu
IMAGE="$1"
docker network create smoke >/dev/null
trap 'docker logs smoke-app 2>&1 | tail -60; docker rm -fv smoke-app smoke-db smoke-search >/dev/null 2>&1; docker volume rm smoke-uploads smoke-backups >/dev/null 2>&1; docker network rm smoke >/dev/null 2>&1' EXIT

docker run -d --name smoke-db --network smoke -e POSTGRES_USER=wcwiki -e POSTGRES_PASSWORD=smoke-test -e POSTGRES_DB=wcwiki postgres:16-alpine >/dev/null
docker run -d --name smoke-search --network smoke -e MEILI_MASTER_KEY=smoke-test-master-key getmeili/meilisearch:v1.12.8 >/dev/null
until docker exec smoke-db pg_isready -h 127.0.0.1 -U wcwiki >/dev/null 2>&1; do sleep 1; done

docker run -d --name smoke-app --network smoke \
  -v smoke-uploads:/app/uploads -v smoke-backups:/opt/backups/wcwiki \
  -e DATABASE_URL="postgresql://wcwiki:smoke-test@smoke-db:5432/wcwiki?schema=public" \
  -e MEILISEARCH_HOST=http://smoke-search:7700 -e MEILISEARCH_API_KEY=smoke-test-master-key \
  -e NEXTAUTH_URL=http://localhost:3000 -e NEXTAUTH_SECRET=smoke-test \
  -e UPLOAD_DIR=/app/uploads -e BACKUP_DIR=/opt/backups/wcwiki "$IMAGE" >/dev/null

tries=0
until docker exec smoke-app wget -q -O - http://127.0.0.1:3000/api/health; do
  tries=$((tries + 1)); [ "$tries" -lt 60 ] || { echo "The app never became healthy"; exit 1; }
  sleep 2
done
echo
docker exec smoke-app wget -q -O - http://127.0.0.1:3000/api/health | grep -q '"status":"ok"'
if docker logs smoke-app 2>&1 | grep -q "Migration deploy failed"; then echo "Migrations failed on a new database"; exit 1; fi
docker exec smoke-app node scripts/backup.js run
docker exec smoke-app node scripts/backup.js drill
echo "Image OK"
