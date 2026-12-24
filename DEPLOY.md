# Putting the site on a Contabo server

You need a Contabo VPS with Ubuntu 24.04 or 26.04 and a domain name. Allow about half an hour, plus the time your domain takes to update.

In every command, replace `SERVER_IP` with your server's address and `example.com` with your domain.

## 1. Point the domain at the server

Where you bought the domain, add two **A** records with your server's IPv4 address: one named `@` and one named `www`.

- **Leave out AAAA (IPv6) records.** The site limits bookings per connection, and over IPv6 this set-up would count all patients as one connection.
- **On Cloudflare, set both records to "DNS only"** (the grey cloud), for the same reason.

If you use a subdomain such as `clinic.example.com`, add one record for it and delete the last block of `Caddyfile`, which begins with `www.`

## 2. Prepare the server

```sh
ssh root@SERVER_IP
apt update && apt install -y docker.io docker-compose-v2 docker-buildx git
git clone https://github.com/AbdelrahmanAmin1/Amin-s-Clinic.git /opt/clinic
cd /opt/clinic
cp .env.example .env
nano .env
```

In the last step, write your domain after `DOMAIN=`, then save with Ctrl+O, Enter and Ctrl+X.

## 3. Start the site

```sh
docker compose up -d --build --wait
```

The first start takes a few minutes. Then open `https://example.com`. The security certificate is arranged for you and renews itself.

The site starts with online booking **off**. Patients see the hours, the address and the phone number.

## 4. Set the clinic's password

```sh
docker compose exec site node scripts/set-password.mjs
```

Choose at least 10 characters. Then sign in at `https://example.com/clinic`. Each device stays signed in for 30 days.

Run the same command to change the password. It signs every device out.

## 5. Set up the clinic, then switch booking on

On the clinic screen, open **المواعيد**:

1. Check the hours and the number of turns for each day. They start at 6 to 9 PM, Saturday to Wednesday, with 12 turns.
2. Add any period with different hours, such as Ramadan.
3. Tick **المرضى يحجزون من الموقع** when the clinic is ready.

**Before step 3, ask a lawyer about Egypt's Personal Data Protection Law.** The site keeps patients' names and mobile numbers, and Contabo's servers are outside Egypt. Clinics may need a licence, and storing data abroad may need a permit.

### Every evening

Someone has to keep the clinic screen open:

- Press **ابدأ**, then **التالي**, as patients go in. Tickets on patients' phones follow it.
- Add everyone who books by phone or walks in. Otherwise the site offers turns that are already taken.
- If you close an evening that has bookings, the screen lists who to call.

## 6. Keep copies somewhere else

The site copies its database every day and keeps 14 days of copies. They sit on the same server, so also download them regularly. From your own computer:

```sh
scp -r root@SERVER_IP:/var/lib/docker/volumes/clinic_data/_data/backups clinic-backups
```

These files hold patients' names and numbers. Keep them on an encrypted disk, and delete them after 14 days, because the privacy page promises that.

To go back to a copy, list them and put one in place. **Bookings made after that copy are lost.**

```sh
cd /opt/clinic
docker compose exec site ls /data/backups
docker compose stop site
docker compose run --rm site sh -c "cp /data/backups/clinic-2027-01-31.db /data/clinic.db && rm -f /data/clinic.db-wal /data/clinic.db-shm"
docker compose up -d --wait
```

## 7. Update the site

```sh
cd /opt/clinic
git pull
docker compose up -d --build --wait
docker image prune -f
```

Bookings and settings are kept. Update at a quiet hour, because the site pauses for a few seconds.

Once a month, also update the server and the web server in front of the site:

```sh
apt update && apt upgrade -y
docker compose pull caddy && docker compose up -d
```

After a restart of the server, the site comes back by itself.

## If something is wrong

| What you see | What to do |
|---|---|
| The browser can't find the site | The domain isn't pointing here yet. `ping example.com` should show your server's address. |
| A certificate warning | Run `docker compose logs caddy`. The usual cause is a missing or wrong A record. |
| "الموقع متوقف مؤقتًا" with the phone number | The site has stopped. Run `docker compose logs site`, then `docker compose up -d`. |
| Patients can't book | Check that online booking is on, and that the evening is open and has turns left. |
| Forgotten password | Repeat step 4. |
