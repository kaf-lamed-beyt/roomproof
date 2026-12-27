# How I Found It

Photo reports for moving in and out of a rented home. People photograph each room at move-in and
again at move-out, and pay once per home for a sealed PDF that shows both side by side.

The name is a working title. To change it, edit `shared/brand.ts` and `name` in `wrangler.jsonc`.

## How it earns

Making a report and downloading a watermarked draft is free. Sealing costs one payment per home
(`$9` to start) and covers the move-in report, the move-out report and any corrections.

## How it works

* A small Cloudflare Worker serves the site and the API. There are no accounts and there's no database: the payment
  provider keeps the payment, the PDF keeps the seal, and the browser keeps the home.
* The PDF is built in the browser. The Worker asks Polar or BACHS whether the home is paid for, every time, then signs
  the PDF's SHA-256 and the current time. A refunded payment can't seal. A partly refunded one still can.
* `/check` compares a PDF with its seal in the browser. It proves the file hasn't changed since it was sealed,
  not who took the photos or when.
* The PDF carries the report's data, so opening it on the homes page brings the home back on any device.
* The landing page names the visitor's city, which Cloudflare guesses from their connection. We don't store it. An
  advert can set it with `?city=Leeds`.

## Run it

Needs Node 22.12 or newer. `wrangler` and `@cloudflare/vite-plugin` are pinned because later releases need 22.19.

```bash
pnpm install
cp .env.example .env
pnpm keygen   # paste the line it prints into .env
pnpm dev      # http://localhost:5180
```

Without payment keys everything works except sealing. Restart `pnpm dev` after changing `.env`.
Locally the city is looked up once, when the server starts, so restart it after switching a VPN on or off.

## Take payments

Each provider appears in the payment dialog once its keys are set. Either works alone.

**Polar**

1. In the sandbox (https://sandbox.polar.sh/start), create a one-time product that costs the same as `PRICE_USD`.
2. Create an access token with `checkouts:read`, `checkouts:write` and `orders:read`.
3. Fill in `POLAR_ACCESS_TOKEN` and `POLAR_PRODUCT_ID`, then pay with card 4242 4242 4242 4242.
4. To go live, repeat in the live dashboard and set `POLAR_API_URL=https://api.polar.sh`.

**BACHS**

Set `BACHS_SECRET_KEY`. Set `PRICE_NGN` too and visitors in Nigeria can pay by naira bank transfer.

## Deploy

The live site is https://howifoundit.com. Its address, price and support email are in `wrangler.jsonc`.

1. `npx wrangler login`
2. `pnpm run deploy`
3. Make the live seal key. This sends it to Cloudflare without saving or showing it. Never use the one in `.env`, which is only for practice.

   ```bash
   node scripts/keygen.mjs | cut -d= -f2- | npx wrangler secret put SEAL_PRIVATE_KEY
   ```

4. Add the payment keys with `npx wrangler secret put <NAME>`: `POLAR_ACCESS_TOKEN` and `POLAR_PRODUCT_ID`, or `BACHS_SECRET_KEY`, or all of them. Use live keys, not sandbox ones.

`PRICE_NGN` is optional. Add it under `vars` in `wrangler.jsonc`.

**Don't change the live `SEAL_PRIVATE_KEY` once reports have been sold.** The check page only knows the current key, so older
reports would stop checking out. The public half below isn't secret, and with it the check page can be taught to accept
reports from an old key.

```text
Live public key, since 27 December 2026
MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAERLIfXFdLvw4Dk2YQnfBQP6ImpWGa4LLagYDar7DoZ+E28NUMvH7N/NxTstWLi6lai/K3OAg+xAOnYQj55oco8g==
```

## Known limits

* A report sealed before a refund still checks out, because the seal lives in the file.
* A chargeback only blocks sealing if the provider reports it as a refund.
* Anyone holding a sealed PDF can reopen it and seal a new version, which carries its own later time.

## Report fonts

PDFs need plain font files, so `src/fonts` holds three made from the site's own by `src/fonts/make.py`.
Letters they don't have are drawn by the browser and go in as a picture.

## Start page photos

The rooms come from `src/lib/room.ts`, by country code, and the pictures are in `src/photos`.

There is one for the US and Canada, one for Nigeria and Ghana, and one for everyone else. All three are 3D renders, a before and an after from the same camera, not photos of real homes.

The rooms themselves are Python scripts in `rooms/`, drawn with Blender. They need Python 3.13. To change one, edit its script (`lagos.py` or `america_europe.py`) and render it again. That replaces the pictures in `src/photos` and takes about a minute each.

```bash
python3.13 -m venv ~/.venvs/rooms && ~/.venvs/rooms/bin/pip install bpy==5.3.1 pillow
```

```bash
PYTHON=~/.venvs/rooms/bin/python ./rooms/render.sh lagos
```

If you move something, update its `ring` and `box` in `src/lib/room.ts` too.
