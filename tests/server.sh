#!/usr/bin/env bash
# Goes through DEPLOY.md on a real set-up: HTTPS, the password command, a booking,
# a restart and a restored copy. It erases bookings, so it only runs on a test
# machine: write DOMAIN=localhost in .env and start everything first.
set -euo pipefail

grep -qx 'DOMAIN=localhost' .env || { echo 'This is only for a test machine with DOMAIN=localhost in .env.'; exit 1; }

site=https://localhost
password='a long test password'
jar=$(mktemp)
ask() { curl --silent --show-error --insecure --header "Origin: $site" --cookie "$jar" --cookie-jar "$jar" "$@"; }
code() { ask --output /dev/null --write-out '%{http_code}' "$@"; }
send() { ask --header 'Content-Type: application/json' --data "$1" "$site$2"; }
check() { # what, expected, actual
  if [[ $2 == "$3" ]]; then echo "ok     $1"; else echo "WRONG  $1: expected '$2', got '$3'"; exit 1; fi
}
wait_for_site() { docker compose up --detach --wait --wait-timeout 60 site; }

check 'plain http moves to https' 308 "$(code http://localhost/)"
check 'www moves to the main address' "$site/en/" \
  "$(ask --output /dev/null --write-out '%{redirect_url}' --resolve www.localhost:443:127.0.0.1 https://www.localhost/en/)"
check 'the home page opens' 200 "$(code $site/)"
headers=$(ask --output /dev/null --dump-header - --header 'Accept-Encoding: gzip' $site/ | tr -d '\r')
check 'browsers are told to stay on https' 1 "$(grep -ic '^strict-transport-security:' <<< "$headers")"
check 'the page is compressed' 1 "$(grep -ic '^content-encoding: gzip' <<< "$headers")"
check 'the site does not run as root' node "$(docker compose exec -T site whoami)"

echo "$password" | docker compose exec -T site node scripts/set-password.mjs
check 'the clinic signs in' 303 "$(code --data-urlencode "password=$password" $site/clinic)"
check 'online booking goes on' '{"ok":true}' "$(send '{"do":"settings","online":true}' /api/clinic)"

free=$(ask $site/live/en | grep -oE '<input[^>]*name="day"[^>]*>' | grep -v disabled | grep -oE '[0-9]{4}-[0-9]{2}-[0-9]{2}')
day=${free%%$'\n'*}
booked=$(send "{\"day\":\"$day\",\"name\":\"Test Patient\",\"phone\":\"01012345678\",\"visit\":\"new\",\"consent\":true,\"lang\":\"en\"}" /api/bookings)
echo "       booked for $day: $booked"
ticket=$(grep -oE '[a-z2-9]{12}' <<< "$booked")
check 'the ticket opens' 200 "$(code "$site/t/$ticket")"

docker compose restart site
check 'a visitor during the restart gets the page' 200 "$(code $site/)"
wait_for_site
check 'the ticket is still there afterwards' 200 "$(code "$site/t/$ticket")"

copies=$(docker compose exec -T site ls /data/backups)
copy=${copies##*$'\n'}
docker compose stop site
check 'the clinic number shows while the site is down' 1 "$(ask $site/ | grep -c 'tel:0227788541')"
docker compose run --rm -T site sh -c "cp /data/backups/$copy /data/clinic.db && rm -f /data/clinic.db-wal /data/clinic.db-shm"
wait_for_site
check 'the copy made before the booking is back' 404 "$(code "$site/t/$ticket")"

if docker compose logs caddy | grep -E "remote_ip|client_ip|$ticket"; then
  check 'the log keeps no visitor or ticket' none found
fi
echo 'ok     the log keeps no visitor or ticket'
