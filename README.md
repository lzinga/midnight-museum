# Midnight Museum · The Lantern Watch 3D · 8 keepers + 1 ghost

Already hosting an earlier version? Replace index.html and refresh every device after Pages finishes deploying. All players must use this version.

Upload index.html to the root of your GitHub repository. The game includes Three.js, PeerJS and QR generation in that single file. No npm, API keys or build step required.

1. Create a public repository, for example midnight-museum.
2. Select Add file → Upload files. Upload index.html and commit to main.
3. Under Settings → Pages, choose Deploy from a branch, main, / (root), then Save.
4. Once deployment finishes, open the HTTPS address shown in Pages. For example, https://YOURNAME.github.io/midnight-museum/
5. Choose Host on TV on the TV computer. On the phone, scan the QR code or visit the same site, choose Join a room and enter the six-character code. Choose Play as ghost or Keeper controller. Select Start hunt on the TV.

## The cats

Open Meet the cats to see each model. Use Previous and Next or the left and right arrows. Drag the cat to turn it. The gallery previews the roster. Keeper numbers determine which model you play.

| Keeper | Breed inspiration | Coat | Sweater |
|---|---|---|---|
| 1 | Bombay | Midnight black | Honey |
| 2 | Siamese | Seal point | Cornflower |
| 3 | American Shorthair | Ginger tabby | Poppy |
| 4 | Scottish Fold | Blue grey | Sage |
| 5 | Turkish Angora | Snow white | Lilac |
| 6 | Japanese Bobtail | Calico | Tangerine |
| 7 | Maine Coon | Brown tabby | Oatmeal |
| 8 | Ragdoll | Blue point | Rose |

The high camera follows the keepers. WebGL 2 renders the models, walls, lighting fixtures and exhibits. A canvas layer draws the floor, flashlight beams, shadows, effects and HUD. Without WebGL 2 the game falls back to illustrated play and static portraits. The fallback does not support rotating the models.

## TV lobby

Select Fullscreen for couch play. Use a mouse, keyboard arrows and Enter, or the controller D-pad and A to select Host on TV. The ghost player scans the ticket or enters its code on the same site. Start hunt unlocks when the ghost connects.

The golden-coated keeper is ready on keyboard. Press A on a controller to take over P1. Additional controllers join the other slots with A. Press B to drop a controller in the lobby. Press the controller Start button to begin once the ghost connects. Select Practice to play against the computer.

## Extra keepers

Up to eight keepers share the TV, with one additional ghost on a private screen. Browser and hardware limits vary. If some gamepads are missing, use phones as controllers instead. Every phone can use the same QR or code. The ghost chooses Play as ghost. Everyone else chooses Keeper controller. The ghost must join before the host can start.

A keeper phone displays its player number, two thumbsticks and a Focus toggle. Watch the TV to play. Leave the controller screen awake. Phones can also use a paired gamepad. The keyboard shares P1 with the first gamepad. Phone controllers fill available slots from P2 through P8, then take over P1 if no gamepad is in that slot. Press Leave to release a phone slot. The host can see the assigned controls in the lobby.

## Navigating the labyrinth

Each round generates a connected 13 by 9 maze in a candlelit museum. Five pendant seals are distributed across the floor. Walls and plinths block movement and flashlight beams.

The TV follows active keepers and pulls back as they separate. The ghost gets an independent camera. Press M, tap Map, or press the left bumper on the viewing device to switch between tracking and the full floor. The minimap shows seals, players and the visible area. The ghost stays hidden from the TV while unlit.

## The seal hunt

Five rings contain pendant seals. Stand inside the dotted ring to fill the progress arc. The first side to claim three wins. A completed seal stays locked until the next round.

- Keepers need six seconds per neutral seal. Two or more together are faster. Follow the ripples and shine your flashlight at the ghost to interrupt its progress or capture it.
- The ghost needs eight seconds per neutral seal. Stay out of the light and use Boo to stun nearby keepers. If three minutes pass without a keeper victory, the ghost wins.
- Both sides in the circle stall each other unless the ghost is lit or the keepers are stunned. Progress remains when you leave. The opposing team can reverse partial progress.
- Practice uses a computer ghost with a longer eleven-second claim time.

## Play

One ghost faces one to eight keepers. Keep the host tab visible and both screens awake. Use landscape on the phone.
- Keepers move with WASD, aim with mouse or arrows and focus with Space. On gamepads press A to join, use both sticks and RT to focus. The first controller shares the golden-coated keeper with the keyboard. P pauses. Esc returns to the lobby.
- Ghost uses touch or left stick and A/B. Dash escapes and Boo stuns nearby keepers. Survive three minutes. Keepers win with four cumulative seconds of exposure, faster with overlapping or focused beams.
- For solo play select Practice. To close a room return to the lobby and choose Back.

## Sound

Tap or click a button or press a key to enable browser audio. Music and Effects can be switched independently from the home screen or the TV pause screen. Each browser remembers its settings. The TV plays the music during multiplayer. Phones play local button cues. Some browsers require a tap or key press even when using a gamepad.

## Connections

GitHub Pages serves the game. PeerJS Cloud handles room discovery, and WebRTC carries game data. Internet access is required. The TV keeps the game in memory, so keep its tab visible and **do not refresh the host during play**.

- If a phone drops, leave its tab open. It retries six times. Reloading that same phone tab also requests its previous role where session storage is available. Keeper seats are held for 45 seconds after a detected disconnect.
- The hunt pauses after 3.5 seconds without ghost input or when its channel closes. It resumes automatically when input returns after an interruption. A manual pause still requires Resume. Choosing Leave intentionally releases the seat.
- If joining repeatedly fails, check the code, use the same home Wi-Fi, and avoid isolated guest networks. The browser requests a screen wake lock where supported. Keep the phones awake and in the foreground.
- Discovery uses a shared service with no availability guarantee. Google and Cloudflare STUN help browsers find direct routes. Some networks require a TURN relay. The game retains PeerJS's default relay settings, whose availability is not guaranteed. No dedicated relay, accounts or persistent game server are included.

Only share the code with intended players. Anyone who knows it can take the vacant ghost seat.
