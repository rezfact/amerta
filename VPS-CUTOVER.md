# VPS cutover: Meridian → og-meridian (`/opt/meridian`)

Drop-in replacement. Persistent data + **all logs** live under `/opt/meridian/meridian-data/`.

## Preconditions

- Code ready on the build host (this repo)
- Contabo SSH alias `contabo` works
- Existing container named `Meridian` (optional — will be stopped)

## Cutover

```bash
# On VPS
sudo mkdir -p /opt/meridian
# copy/rsync this repo into /opt/meridian (or git clone)
cd /opt/meridian

# Reuse prior data if present (e.g. /opt/ddlm-local-model/meridian-data)
# otherwise seed from example:
mkdir -p meridian-data/logs
cp -n user-config.example.json meridian-data/user-config.json
for f in state.json lessons.json pool-memory.json strategy-library.json \
         decision-log.json signal-weights.json hivemind-cache.json \
         smart-wallets.json token-blacklist.json dev-blocklist.json; do
  test -f meridian-data/$f || echo '{}' > meridian-data/$f
done

# Stop old Meridian (any compose project)
docker ps -a --filter name=Meridian --format '{{.ID}} {{.Names}} {{.Image}}'
docker stop Meridian 2>/dev/null || true
docker rename Meridian Meridian-old-$(date +%Y%m%d) 2>/dev/null || true

# Keep logs forever under meridian-data/logs (bind-mounted)
docker compose -f docker-compose.vps.yml up -d --build
docker logs -f Meridian
```

Expect:

- `Strategy profile: phase1`
- `Computed deploy amount: 0.55 SOL` (or wallet-scaled)
- `Screening LLM cache warm-up sent` (DeepSeek + cache)

## Rollback

```bash
docker compose -f docker-compose.vps.yml down
docker start Meridian-old-YYYYMMDD   # or prior compose project
```

Do **not** wipe `meridian-data/` — state, lessons, and logs are the eval corpus.
