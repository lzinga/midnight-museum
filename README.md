# Midnight Museum · The Lantern Watch 3D · 2–8 players including the ghost

Yes, I know it’s AI slop. But it’s slop I made so my family can have fun when we all get together. If we’re crowded around the TV arguing over who gets to be Bluebell, it’s working.

[Play Midnight Museum](https://lzinga.github.io/midnight-museum/) · [Open Cat Studio](https://lzinga.github.io/midnight-museum/tools/cat-studio.html)

## Family game night

Choose Host on TV. Scan the QR on each phone, or open Join a room and enter the six-character code. Tap Join lobby. Pick a free cat on your phone. Once two people have joined, start the hunt from the TV or first phone.

## Hosting and project files

Publish the repository root with GitHub Pages under **Settings → Pages → Deploy from a branch → main → / (root)**. Keep the folders together when updating. Refresh the TV and phones after deployment. No build step, npm install or API key is required for the default game.

### Windows development

Install [Node.js 22 or newer](https://nodejs.org/). No package install is needed. Open the repository folder in Codex to work on it locally.

- Double-click **Play.cmd** or run `npm start` and open [the local game](http://127.0.0.1:3714/). Keep the console open while testing. Press Ctrl+C to stop it.
- Double-click **Test.cmd** or run `npm test` to run the automated tests.
- For phone testing on a trusted Wi-Fi network, run `npm start -- --lan` and open the printed LAN address on the TV before creating a room. Allow access on private networks if Windows asks. Use the address for the Wi-Fi adapter so the QR code works on other devices. PeerJS signaling still needs internet access.
- For the cat editor, visit [local Cat Studio](http://127.0.0.1:3714/tools/cat-studio.html).

### Where to make changes

| File or folder | What lives here |
|---|---|
| `index.html`, `style.css` | Game screens and responsive layouts |
| `src/main.js` | Creates the session and connects the systems |
| `src/core/` | Round lifecycle, host simulation, rules, movement and collision |
| `src/controls/` | Keyboard, controllers, phone UI, prediction and vibration |
| `src/net/` | Lobby, PeerJS connections, messages and optional relay |
| `src/sound/` | Adaptive music, effects and ambience |
| `src/view/` | Rendering, menus and gallery |
| `src/content/cats.js`, `src/view/models.js` | Cat roster, seat assignments and 3D models |
| `src/content/maps.js`, `src/view/scenery.js`, `maps/` | Moving scenery and illustrated maps |
| `assets/`, `audio/` | Portraits, sprites, menu art, font, songs and effects |
| `vendor/` | Bundled Three.js, PeerJS and QR code libraries |
| `tools/`, `tests/`, `relay/` | Cat Studio, automated tests and optional relay |


The scenery uses the shared hunt timer. The coaster follows a closed 3D spline, the wheels carry suspended cabins, and waves, spray and lights move across the illustrated terrain. The scenery layer uses Canvas 2D to project 3D coordinates with or without WebGL. Enabling reduced motion freezes the ride and weather animations. No extra network messages are sent.

## The cats

Open Meet the cats to see each model. Use Previous and Next or the left and right arrows. Drag the cat to turn it. In the phone lobby, tap a cat to claim it. The TV confirms your choice and marks it taken for everyone else. You keep your player number when you change cats. Controllers get an available cat automatically. One phone still becomes the ghost at random.

| Roster | Cat | Coat | Sweater |
|---|---|---|---|
| 1 | Bombay | Midnight black | Honey |
| 2 | Siamese | Seal point | Cornflower |
| 3 | American Shorthair | Ginger tabby | Poppy |
| 4 | Scottish Fold | Blue grey | Sage |
| 5 | Turkish Angora | Snow white | Lilac |
| 6 | Japanese Bobtail | Calico | Tangerine |
| 7 | Maine Coon | Brown tabby | Oatmeal |
| 8 | Bluebell · Fluffy Ragdoll | Blue lynx point | Rose |
| 9 | Plum · Shorthair | Gray with green eyes | Plum |

### Add a family cat

1. Open [Cat Studio](https://lzinga.github.io/midnight-museum/tools/cat-studio.html) in a WebGL 2 browser. Choose a photo to use as a visual reference. The photo stays in that tab.
2. Pick the closest cat model. Adjust the fur, points, eyes, sweater and player ring by hand. Give the cat a unique name and a short coat description.
3. Download the rendered PNG and put it in `assets/cats/` with the suggested filename.
4. Copy the generated entry into the `cats` array in [src/content/cats.js](src/content/cats.js). Separate entries with commas. Keep at least eight cats. Extra cats appear in the picker without adding more player seats.
5. Commit the roster entry and PNG together. Check **Meet the cats** and the phone lobby after deployment.

The starting model determines the ears, markings and fluff. To sculpt a new pattern, edit [src/view/models.js](src/view/models.js). The game only needs the rendered portrait and roster entry. Keep private reference photos out of the public repository.

The TV shows the full map. Each keeper phone has a personal follow camera. WebGL 2 renders the characters over illustrated Washington scenery. A canvas layer draws the floor, flashlight beams, shadows, effects and HUD. Without WebGL 2 the game falls back to illustrated play and static portraits.

## TV lobby

The fullscreen button is available on the menu, in the lobby and during play. If iPhone Safari blocks fullscreen, use Share → Add to Home Screen and open the game from the new icon. On TV, navigate with keyboard arrows and Enter or the controller D-pad and A. The first connected phone can start the hunt. If that phone leaves, the next connected phone gets the button.

Hosting is spectator-only. The TV keyboard can pause or change cameras but does not control a cat. The hunt requires one ghost and at least one keeper. Press A in the lobby on a connected gamepad to join, B to drop out and Start to begin. For solo keyboard play select Practice.

## Extra keepers

Two to eight players share the lobby. At least one must join on a phone or tablet. When the hunt starts, the TV randomly chooses one joined private screen as the ghost. Controllers connected directly to the TV always play keepers. Everyone joins with the same button. At the start of each hunt a ticking portrait wheel reveals the ghost on the TV and each player’s role on their own screen. The round clock waits for the reveal. The next round selects a different phone if possible. If your browser limits the number of controllers, join additional players by phone.

During the hunt each keeper phone follows its own cat. The left stick moves, the right stick aims and Focus narrows the beam while increasing its reach. Tap Map to check your position and tap Close to return. Your colored arrow marks your position and the diamonds are seals. Keep the tab visible. Tap Leave to release the seat. Players can also use gamepads paired to their phones.

### Ghost warnings

When the ghost approaches, your cat shivers and a question mark turns into an exclamation point. The warning gives distance clues even through a wall, without indicating direction. Supported keeper phones vibrate in five steps, with longer and more frequent pulses at close range. Tap **Buzz off** to silence them. The choice is saved in this browser. A browser may require a tap first or suppress vibration. iPhones and other devices without the Vibration API still show the visual warnings. Reduced motion keeps the symbol and removes the shiver.

## Washington maps

Use the Map button on the home screen or in the TV lobby to cycle through three illustrated Washington locations. Wild Waves in Federal Way winds past a wooden coaster, slides and a Ferris wheel. Seattle Waterfront follows piers and market stalls along Elliott Bay. Rainier After Dark crosses forest bridges below Mount Rainier. These are stylized interpretations with fixed paths, five seal locations and three shuttle routes each. A new round ID resets exploration without changing the layout.

The TV starts with a full-map view. Select Follow to track the keepers, then Map to return. M and the left bumper also switch views. The ghost has an independent camera. Only the ghost sees its own marker on the minimap. On the floor the ghost fades in at the edge of a beam and briefly appears when using Boo. A successful Boo makes nearby cats jump and shiver.

Fog of war clears around you and anywhere your flashlight reaches. Explored floor stays dimly visible until the round ends. The TV combines the keepers’ sight, while each phone remembers its own explored area. The ghost has an unobstructed view. The wide beam covers more floor and Focus reaches farther. A direct hit makes the ghost recoil and shield its eyes.

Three brass platforms shuttle along marked routes. The chevrons point toward the next stop. Step aboard to ride and walk off to dismount. Occasionally the lamps and sky brighten, briefly revealing a translucent ghost. Keeper phones receive its position only during reveals within sight and range. Only direct flashlight contact builds capture. Reduced motion suppresses the brightness pulses while retaining the gameplay cue.

## The seal hunt

Five rings contain pendant seals. Stand inside the dotted ring to fill the progress arc. The first side to claim three wins. A completed seal stays locked until the next round.

- Keepers need six seconds per neutral seal. Two or more together are faster. Sweep the corridors and shine your flashlight at the ghost to interrupt its progress or capture it.
- In multiplayer, haunting takes six seconds against one keeper, dropping by half a second per additional keeper to a minimum of four. Haunting a seal immediately recharges Dash. Stay out of the light and use Boo to stun nearby keepers. If three minutes pass without a keeper victory, the ghost wins.
- Both sides in the circle stall each other unless the ghost is lit or the keepers are stunned. Progress remains when you leave. Clearing partial enemy progress takes half the usual time. At two seals each, an arrow points to the last seal.
- Practice uses a computer ghost with a longer eleven-second claim time.

## Play

One ghost faces one to seven keepers. Keep the host tab visible and both screens awake. Use landscape on the phone.
- In Practice use WASD, aim with the mouse or arrow keys and focus with Space. On gamepads press A to join, use both sticks and RT to focus. P pauses and Esc returns to the lobby.
- Ghost uses touch or left stick and A/B. Dash crosses walls in the direction you face and lands on clear ground on the map. Boo stuns nearby keepers. Survive three minutes. Keepers win with four cumulative seconds of exposure, faster with overlapping or focused beams.
- For solo play select Practice. To close a room return to the lobby and choose Back.

## Sound

Tap or click a button or press a key to enable browser audio. Music and Effects can be switched independently from the home screen or the TV pause screen. Each browser remembers its settings. The TV plays the music during multiplayer. Wild Waves opens with *Glowing Ghouls*, Seattle with *Sparkly Spooky Mansion* and Rainier with *Sparkly Spook Manor*. Tracks rotate on rematches and near the end of a song, with a 3.5-second equal-power crossfade. Both songs follow the same threat level, slowing to 96% when the ghost is far away and rising to 120% as it approaches the nearest active keeper. A nearby dash or Boo briefly raises the intensity. The music softens under scare sounds. Browsers with pitch preservation keep the original key.

The ghost phone and TV play a low orchestral accent for Boo. A successful scare adds a ghost wail, one of two recorded orchestral stingers and a real meow on the TV and on each affected keeper’s phone. A missed Boo gives no sound cue to keeper phones. Tap the screen after a reload to resume audio if needed.

Rain loops quietly on the TV during a hosted lobby and hunt, and in solo practice. Each light flash triggers one of five recorded thunder clips. Effects controls both rain and thunder independently of Music. On phones with browser vibration support, Buzz controls a short double pulse on each flash and the keeper proximity warnings. Vibration support depends on the browser, OS and device settings.

The ghost turns toward its movement direction. A private chevron and minimap arrow show the current dash heading even when stopped. Keeper views and the TV still require a reveal to see the ghost during play.

During the hunt, moving keepers occasionally creak a floorboard. The first keeper to enter an unvisited room can trigger reversed whispers. The ghost can disturb a wall display, with a randomized delay before a glass rattle. These sounds play in mono on the shared screen. No coordinates are sent for them. Each keeper hears their own cat breathing in the higher proximity bands, with a cooldown. Local controllers use the TV for this cue.

The grandfather clock chimes at two minutes, one minute, thirty seconds and midnight. Its ticking marks the last twelve seconds. Lightning triggers switch clicks and a brief electric arc. A recorded vocal growl accompanies Boo on the TV and ghost phone, and reaches only the keeper phones caught by it. The Effects toggle also controls these sounds.

### Audio credits

- [Additional recorded effects and CC0 sources](audio/foley/README.md)

- Weather audio supplied by the project owner includes Dragon Studio’s Gentle Rain 07 (437321) and Dry Thunder (364468), Universfield’s Thunder Strike (124463) and Loud Thunder (192165), and Freesound Community’s Big Thunder Clap (99753) and Thunder Big (30291). These were trimmed, filtered and levelled for the game.
- The owner supplied Dragon Studio’s ghost horror recording (382709) for successful scares.
- *Glowing Ghouls*, *Sparkly Spook Manor* and *Sparkly Spooky Mansion* were supplied by the project owner and converted to MP3 for browser playback.
- [Meow.ogg](https://commons.wikimedia.org/wiki/File:Meow.ogg) by Dan Crosby features his cat Silas. The recording was normalized, faded at the tail and transcoded to MP3. This edited cat recording is available under the same [CC BY-SA 3.0 license](https://creativecommons.org/licenses/by-sa/3.0/).
- The stingers layer live horn, tuba, tenor trombone, violin, timpani, cymbal and gong recordings from [Versilian Studios Chamber Orchestra 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), released under [CC0](https://github.com/sgossner/VSCO-2-CE/blob/master/LICENSE). The samples were trimmed, retuned, mixed and given short echoes.

## Connections

GitHub Pages serves the game. PeerJS Cloud handles room discovery, and WebRTC carries game data. Internet access is required. The TV keeps the game in memory, so keep its tab visible and **do not refresh the host during play**.

Phones show round-trip latency in milliseconds and link quality based on delay, variation in delay and congestion. Direct or Relay appears when the browser reports the route. The TV lobby lists phone latencies. During a hunt, the TV shows the weakest link.

The TV sends changed values between full refreshes every two seconds. A phone requests a fresh snapshot after a gap. Each link adjusts its own update rate. Phones predict short movements locally and smooth position corrections. The TV decides collisions, scares and scores.

- If a phone drops, leave its tab open. It retries six times and waits while the browser reports being offline. Reloading that same phone tab also requests its previous role where session storage is available. Keeper seats are held for 45 seconds after a detected disconnect.
- The hunt pauses when the last keeper disconnects, after 3.5 seconds without ghost input, or when the ghost channel closes. It resumes automatically when input returns after an interruption. A manual pause still requires Resume. Choosing Leave intentionally releases the seat.
- If you see Room not found, refresh the TV and create a new room. Scan the new QR, which uses a fresh URL per room. If the TV is found but the devices cannot connect, try the same home Wi-Fi and avoid isolated guest networks. Keep the tabs open and visible.
- Discovery uses a shared service with no availability guarantee. Google and Cloudflare STUN help browsers find direct routes. Some networks require a TURN relay. The game retains PeerJS's default relay settings, whose availability is not guaranteed. No dedicated relay, accounts or persistent game server are included.

Only share the code with intended players. Anyone with the code can join an open seat. If the ghost cannot reconnect, return to the lobby on TV and start a new draw.

## Optional WebSocket relay

GitHub Pages can keep serving the game while a [Cloudflare Worker with Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/) forwards messages between the TV and phones. This avoids direct WebRTC negotiation and TURN dependencies. It adds a server round trip and requires a Cloudflare account. The default blank relay address keeps PeerJS active.

1. Use a Cloudflare Workers Free account. In `relay/wrangler.toml`, verify that `GAME_ORIGIN` matches the Pages origin, without a trailing slash or repository path. This repository uses `https://lzinga.github.io`.
2. With Node.js installed, run `npx wrangler@4 login` and then `npx wrangler@4 deploy --config relay/wrangler.toml` from the repository root.
3. Copy the deployed Worker origin and change its scheme to `wss`. Set `const relayOrigin='wss://midnight-museum.YOUR-SUBDOMAIN.workers.dev'` in `src/net/relay.js` using your actual address without a trailing slash. Commit that change to main and reload all devices after Pages deploys. QR codes and room codes work the same way.
4. To switch back to PeerJS, clear the address and redeploy. A room uses one transport throughout a session.

The Worker uses SQLite-backed Durable Objects with WebSocket hibernation. It forwards messages without saving game state. The free plan has daily limits including 100,000 Durable Object requests, with 20 incoming WebSocket messages counting as one request for billing. Monitor usage. A public relay has no account authentication and can exhaust the quota. Share codes privately and keep any Cloudflare API tokens out of the repository.

## Network checks

Run `node --test` with Node.js 22 or newer. The tests exercise snapshot recovery, spectator hosting, keeper visibility, map connectivity and per-phone rate changes without contacting a server.
