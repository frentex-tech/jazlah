# Staging server

Staging runs the production stack (`../production/compose.yml`) with `compose.yml` here on top: the same images and settings, `DEPLOYMENT_ENV=staging`, SMS codes logged instead of sent, fake payments, and no public landing site. It has three hosts behind Caddy (`Caddyfile`): the API, the dashboard and media. Every push to `develop` deploys it (`.github/workflows/deploy-staging.yml`). Until the server exists, that workflow skips and passes.

- **Server:** `/opt/jazla-staging/src` holds the deployed commit and `/opt/jazla-staging/.env` the settings and secrets (`env.example`, filled by `bootstrap.sh`). The workflow signs in as `deploy`, a user in the `docker` group, never as root.
- **Logs:** `cd /opt/jazla-staging/src/deploy/staging && docker compose -f ../production/compose.yml -f compose.yml --env-file /opt/jazla-staging/.env logs -f api worker`.

## Bring-up: the owner's steps

About 20 minutes, once.

1. **Buy the VPS.** Ubuntu 24.04, at least 2 vCPU and 4 GB RAM, because the API and dashboard images are built on the box. Note its IPv4 address. Root SSH access is needed once, for step 4.
2. **DNS at Hostinger.** For the domain, add 3 **A records** pointing to the VPS address. These names are suggestions; any three subdomains work:

   | Type | Name | Points to |
   |---|---|---|
   | A | `api-staging` | the VPS IPv4 |
   | A | `dashboard-staging` | the VPS IPv4 |
   | A | `media-staging` | the VPS IPv4 |

   Caddy gets the HTTPS certificates by itself, as soon as the names resolve.
3. **A deploy key**, on your own computer. It is used only by GitHub to reach staging:
   ```bash
   ssh-keygen -t ed25519 -N '' -C jazla-staging-deploy -f jazla-staging-deploy
   ```
   This makes `jazla-staging-deploy` (private) and `jazla-staging-deploy.pub` (public).
4. **Bootstrap the server**, as root over SSH. Use your three host names and the contents of `jazla-staging-deploy.pub`:
   ```bash
   curl -fsSL https://raw.githubusercontent.com/frentex-tech/jazlah/develop/deploy/staging/bootstrap.sh \
     | bash -s -- api-staging.<domain> dashboard-staging.<domain> media-staging.<domain> '<contents of jazla-staging-deploy.pub>'
   ```
   It does the following, and starts nothing:
   - installs Docker;
   - turns on automatic security updates;
   - opens only SSH, 80 and 443 in the firewall;
   - creates the `deploy` user;
   - writes `/opt/jazla-staging/.env` with fresh random secrets.
5. **Three GitHub secrets.** In the repository, go to Settings, then Secrets and variables, then Actions, then New repository secret:

   | Secret | Value |
   |---|---|
   | `STAGING_HOST` | the VPS IPv4 |
   | `STAGING_SSH_KEY` | the whole contents of `jazla-staging-deploy` (the private file) |
   | `STAGING_KNOWN_HOSTS` | the output of `ssh-keyscan -t ed25519 <VPS IPv4>`, run from your computer |

6. **First deploy.** In Actions, open **Deploy staging** and click **Run workflow** on `develop`. After that, every merge into `develop` deploys.
7. **Check it.** `https://api-staging.<domain>/v1/health/ready` answers 200, and the dashboard opens at `https://dashboard-staging.<domain>`.

## After the first deploy (the team, over SSH as `deploy`)

```bash
cd /opt/jazla-staging/src/deploy/staging
c() { docker compose -f ../production/compose.yml -f compose.yml --env-file /opt/jazla-staging/.env "$@"; }
c exec api node dist/create-admin.js 05XXXXXXXX                        # the first admin (idempotent)
c exec api node dist-seed/prisma/seed/seed.js --allow-staging          # demo data (idempotent)
```

The seed prints an `AUTH_REVIEW_ACCOUNTS` line. Add it to `/opt/jazla-staging/.env`, then run the workflow again.

## Notes

- **Not changed by bootstrap:** the SSH server configuration (password login, root login). Harden it once you sign in with keys.
- **Backups:** none on staging. Its data is disposable.
- **Landing site:** off on staging. `--profile landing` would start it, but the Caddyfile has no host for it.
