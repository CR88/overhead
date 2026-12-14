# Overhead

A plane tracker for your own wall. It shows the plane going past your window right now, in the style of an LED departure board, with no ads and no account.

![The wall showing a British Airways A320 from Edinburgh to Heathrow, 2.9 miles away](docs/wall.png)

## What it shows
**Wall** (`/`): the nearest plane, with airline, route, aircraft, height, distance and direction. Below it is a list of what just went over.

If nothing is near, it counts down to the next one:

![The wall counting down to a KLM flight from Amsterdam to Bristol, due in 5 minutes](docs/wall-next.png)

Military aircraft get their own look:

![The wall in green, showing an RAF A400M Atlas with a drawing of the aircraft](docs/wall-military.png)

**Radar** (`/radar`): every plane around you on a simple map.

<img src="docs/radar.png" width="360" alt="The radar page on a phone, with planes around London and a list of what just went over">

The pictures use made-up flights around Big Ben.

## About
It is one small Node server with no packages to install and no API keys. It is made for the UK: the map and the position check only cover the UK.

## Run it
You need Node 22 or later.

1. Copy `config.example.json` to `config.local.json` and put in your own latitude and longitude. The example is Big Ben.
2. Run `node server.mjs`
3. Open http://localhost:4620

You can also change the position later under Settings on the page. Set `PORT` to use another port. To run the tests: `node --test test.mjs`

## On other screens
The server only listens on the computer it runs on. To see it on a phone, tablet or TV, put something private in front of it, such as [Tailscale Serve](https://tailscale.com/kb/1312/serve). `SCREEN-SETUP.md` covers old iPads, Fire tablets and TVs.

**Don't put it on the public internet.** There is no sign-in, and the page includes your exact position.

## Privacy
- Your exact position stays in `config.local.json`, which git ignores, and on your own screens.
- The plane feeds only get an area rounded to 0.1 degrees, about 7 miles. Distances and directions are worked out on your computer.
- Callsigns and registrations of nearby planes are sent to adsbdb.com to look up routes and aircraft.
- No map tiles, outside fonts or analytics.

## How it fits together
- `server.mjs` asks the feed every 5 seconds with a screen open and every 10 without, and pushes one shared result to every screen.
- `lib/feeds.mjs`: adsb.fi, then adsb.lol, then OpenSky. A failing feed is rested. If adsb.lol ever refuses, it is switched off for good (`data/feeds-off.json`).
- `lib/lookups.mjs`: airline, route and aircraft, cached in `cache/`.
- `lib/tracker.mjs`: which plane the wall shows, whether a route is believable, and the "Just went over" list (within 10 miles, kept for 7 days).
- `public/layout.js`: draws the wall into a 128 x 64 block of pixels. Nothing in it needs a browser, so it could feed a real LED panel.
- `public/sw.js` keeps a copy of the pages on the device. Add any new page file to its list.
- `tools/` rebuilds the map and font files from their sources.

## Good to know
- Routes are looked up by callsign, so some are missing or wrong. One that doesn't fit where the plane is and which way it is heading isn't shown.
- The countdown assumes a plane holds its speed and course.
- The feeds are free and run by volunteers. adsb.fi's is for personal, non-commercial use, at no more than one request a second. Check each feed's terms before using this for anything else.

## Credits
- Planes: [adsb.fi](https://adsb.fi), [adsb.lol](https://adsb.lol) (ODbL), [OpenSky Network](https://opensky-network.org)
- Routes and aircraft: [adsbdb.com](https://www.adsbdb.com)
- Coast: Office for National Statistics, licensed under the Open Government Licence v3.0. Contains OS data © Crown copyright and database right 2024
- Towns: [GeoNames](https://www.geonames.org) (CC BY 4.0)
- Airfields: [OurAirports](https://ourairports.com) (public domain)
- Fonts: X11 misc-fixed (public domain)

Not connected with any airline, air force or FlightWall.

## Licence
The code is under the MIT licence: use it, change it and share it as you like. The map, town and plane data keep their own licences, listed above.
