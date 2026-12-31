# Backup and restore

CK-RMS data should be backed up before updates, migrations, or moving to a new machine.

## Backup checklist
- Stop or pause writes where possible so the backup is consistent.
- Back up the database and any uploaded files/config needed to run the app.
- Store at least one copy outside the server (external drive or trusted cloud storage).
- Name backups with the date, for example `ck-rms-backup-2026-12-31`.
- Never commit backups, passwords, or `.env` files to Git.

## Restore checklist
- Restore onto a test/staging copy first when possible.
- Verify login, key records, and reports after restoring.
- Re-apply environment variables and firewall rules on the new machine.
- Take a fresh backup immediately after a successful restore.

## Test your backups
A backup that has never been restored is only a hope. Periodically test a restore and note how long it takes.
