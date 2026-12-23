# Backup and Restore

The app container backs up the database every day at 03:10 UTC, and one minute after
starting if the last good backup is more than a day old. Each dump is read back and checked
before it counts. A failed run never deletes older copies, and the newest three are always kept.
After each Sunday's backup the dump is restored into a temporary database
(`wcwiki_restore_drill`), checked and dropped. Results are in **Admin > Backups**.

| Command (inside `wcwiki-app`) | Purpose |
|---|---|
| `node scripts/backup.js run` | Back up now, then copy off-site |
| `node scripts/backup.js drill` | Test-restore the newest backup |

## Permission error on the first run

The backup volume may belong to root from before this version. If Admin > Backups shows
`EACCES` or `permission denied`, run once on the server:

```bash
docker exec -u 0 wcwiki-app chown nextjs:nodejs /opt/backups/wcwiki
```

## Off-site copies (Cloudflare R2)

Backups contain email addresses and password hashes. **Use a private bucket, never `wcwiki-images`.**

1. R2 > Create bucket, for example `wcwiki-backups`. Leave public access off.
2. Add a lifecycle rule that deletes objects under `database/` after 90 days. The app never deletes off-site files.
3. R2 > Manage API tokens > create a token with **Object Read & Write** on that bucket only.
4. In Portainer, set `BACKUP_S3_ENDPOINT` (`https://<account-id>.r2.cloudflarestorage.com`),
   `BACKUP_S3_BUCKET`, `BACKUP_S3_ACCESS_KEY_ID` and `BACKUP_S3_SECRET_ACCESS_KEY`. The stack file must pass
   them to `app`, as `docker-compose.prod.yml` does.
5. Redeploy, press **Backup Now**, and check that Off-site Copy says OK.

To save server space, only the newest three dumps stay on the server once older ones are stored off-site.

Dumps go to `database/`. New and changed uploads go to `uploads/`, without logs. Photos deleted
from the site stay in the off-site copy until removed by hand, including after account deletion.

## Restore production

This replaces the live database. Take a fresh backup first if the database still answers.
Replace `FILE` with a name from Admin > Backups.

```bash
# 1. Load the backup into a new database, next to the live one
docker exec wcwiki-postgres createdb -U wcwiki wcwiki_restored
docker exec wcwiki-app gunzip -c /opt/backups/wcwiki/FILE \
  | docker exec -i wcwiki-postgres psql -q -U wcwiki -d wcwiki_restored -v ON_ERROR_STOP=1 --single-transaction

# 2. Only if that succeeded: swap the two. The old database is kept as wcwiki_before_restore
docker stop wcwiki-app
docker exec wcwiki-postgres psql -U wcwiki -d postgres -v ON_ERROR_STOP=1 \
  -c 'ALTER DATABASE wcwiki RENAME TO wcwiki_before_restore' \
  -c 'ALTER DATABASE wcwiki_restored RENAME TO wcwiki'
docker start wcwiki-app
```

Check the site, then drop `wcwiki_before_restore` a few days later. Uploads are restored by
copying `uploads/` from the bucket into the `uploads` volume.

## Restore drill record

Every quarter, download a dump **from the off-site bucket** and restore it on another machine.

| Date | File | Result | By |
|---|---|---|---|
