# Putting it on a spare screen

These steps use Tailscale, so the page stays private to your own devices. On the computer that runs the server:
`tailscale serve --bg --https=4621 http://127.0.0.1:4620`
Then open `https://<your computer's Tailscale name>:4621/` on each device. Use https: only https lets the page keep the screen awake, and open while the server is off.
Every device needs Tailscale, signed in to the same account.

## Old iPad (simplest)
1. App Store: install Tailscale, sign in, switch it on. Tailscale's site says iOS 16 or later; the App Store listing says 15. An older iPad probably can't join.
2. Settings > Display & Brightness > Auto-Lock > Never. If Never is missing, turn off Low Power Mode. Leave it on charge.
3. Open the address in Safari, then Share > Add to Home Screen, and open it from the new icon. That removes the Safari bars.
4. Optional: Settings > Accessibility > Guided Access keeps it on this one page.
The Auto-Lock step matters: until iPadOS 18.4 a page opened from the Home Screen can't keep the screen awake by itself.

## Fire tablet
1. Settings > Device Options > About: it must be Fire OS 7 or later. Tailscale rules out 5 and 6.
2. Tailscale is no longer in the Amazon Appstore. In Silk, open https://pkgs.tailscale.com/stable/ and download the Universal Android APK. Fire OS will ask to allow Silk to install apps. Tailscale's page covers Fire TV and doesn't mention tablets, so this is likely but not confirmed. It won't update itself.
3. Settings > Device Options: tap the serial number 7 times, then Developer Options > Stay Awake. Leave it on charge.
4. Open the address in Silk and tap Full screen.

## TV
Most TVs can't run Tailscale, so a smart TV's own browser won't reach it. Use one of these:
- Any computer on an HDMI lead, with Tailscale on it and the page in full screen.
- A Fire TV stick on Fire OS 7 or later (not the 4K Select, which can't run Tailscale). Install the same APK and scan the code it shows with a phone. Then Settings > Display & Sounds > Screensaver > Start Time > Never, and open the address in Silk.
Turn off the TV's own power saving or auto-off.

## What it does by itself
- Keeps the screen awake, where the browser allows it, and asks again if the browser lets go.
- Reconnects when the Wi-Fi or the server comes back. After a minute without data it removes the planes and says how old the data is.
- Opens from its own stored copy if the device restarts while the server is off.
- Reloads when a new version is installed. If full screen came from the button, the browser leaves full screen then: tap it again. A Home Screen icon doesn't have this problem.
- Moves the whole picture slowly round a small circle, and the clock sideways, so nothing burns in. On a landscape screen the buttons fade after 20 seconds; touch to bring them back.

Not tried on a real iPad, Fire tablet or TV yet.
