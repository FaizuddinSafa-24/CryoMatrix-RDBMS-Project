#!/bin/sh
set -eu

: "${CRYO_SQL_DEVELOPER:?Set the SQL workbench login name.}"
: "${CRYO_SQL_PASSWORD:?Set the SQL workbench login password.}"

mkdir -p /run/apache2
chown root:www-data /run/apache2
chmod 0750 /run/apache2
umask 027
printf '%s\n' "$CRYO_SQL_PASSWORD" |
    htpasswd -B -i -c /run/apache2/cryomatrix-sql-users "$CRYO_SQL_DEVELOPER"
chown root:www-data /run/apache2/cryomatrix-sql-users
chmod 0640 /run/apache2/cryomatrix-sql-users

exec "$@"
