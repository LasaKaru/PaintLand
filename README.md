# Inkroads — Game Design & Build Guide

**Inkroads** (earlier working title: PaintLand) is a browser 3D game built with Three.js that looks like a moving watercolour sketchbook. Roads peel off the ground and fold into the sky, up walls, across ceilings and through loops. Driving or walking through floating notes plays each street's melody. You can play alone or with friends, walk around as a customisable character in first or third person, and drive a little rover with a gramophone on its roof.

**New to the game?** Read **[How to play](docs/HOW_TO_PLAY.md)**: every key, the gamepad, towns, photo mode, friends and more.

**Running the game?** The **[admin guide](docs/ADMIN.md)** covers how to open the admin panel, change the password, and what you can manage.

**The story:** **[The Lost Palette](docs/STORY.md)**: the characters, the prologue, the eight colours and the ending.

**WebGPU renderer (beta):** **[WEBGPU.md](docs/WEBGPU.md)**: how to switch it on, the automatic fallback to WebGL, and how to judge its speed from the dashboard.

**Music and sound:** **[SUNO.md](docs/SUNO.md)** has ready-to-paste prompts for every theme, song, radio track, story cue and sound effect.

**Microsoft Store:** every push also builds a Store package; the **[Microsoft Store guide](docs/MICROSOFT_STORE.md)** covers the account, the three identity values and the first submission (the Store signs the app, so no certificate is needed).

**Your own server:** **[Domain setup](docs/DOMAIN_SETUP.md)** (point your domain at your server, and set `VITE_API_BASE` / `VITE_SERVER_WS` so the Windows app connects), then the **[self-hosting guide](docs/SELF_HOSTING.md)** for security, updates and backups. On a **Contabo VPS**, the **[Contabo guide](docs/CONTABO.md)** covers everything from buying the domain to the Windows app, with the game and HTTPS running as systemd services (no Docker).

*Paint the road. Then drive up it.* Prefer it real? One slider turns the sketchbook into a realistically lit world with HDR light, reflections, fog and depth of field.

This repository holds the **design documentation** (in [`docs/`](docs/)) and the **game itself** (in [`src/`](src/)), built with TypeScript, Three.js and Vite.

![Milestone 10 screenshots: Chapter 4 Lantern Roads (the Fushimi Inari torii tunnel, the Great Wave barrel roll, Fuji and the pagoda), Lantern Village (the torii avenue and the lantern street), a Road Studio road through Hội An, the livery painter with the painted car behind it, the Road Studio editor, and push-to-talk voice chat in Harbour Town](docs/screenshots/milestone-10.jpg)

<details><summary>Milestone 6 screenshots</summary>

![Milestone 6 screenshots: the main menu in Japanese, Chinese, Hindi, Arabic (right-to-left) and Russian, and a live race results board with two server-verified finishes](docs/screenshots/milestone-6.jpg)

</details>

<details><summary>Milestone 5 screenshots</summary>

![Milestone 5 screenshots: the time-trial leaderboard with a verified run, two players meeting in Harbour Town, the main menu in Sinhala and Tamil, time trials in Sinhala, Harbour Town in Tamil](docs/screenshots/milestone-5.jpg)

</details>

<details><summary>Milestone 4 screenshots</summary>

![Milestone 4 screenshots: Harbour Town in watercolour and realistic styles, the harbour front, a street, walking into the garage ring, touch controls on a phone](docs/screenshots/milestone-4.jpg)

</details>

<details><summary>Milestone 3 screenshots</summary>

![Milestone 3 screenshots: watercolour vs realistic Biscuit Row, realistic Galle Face Green, Lotus Tower, Taj Mahal, Sigiriya, a rainy night, a storm on the Great Wall, photo mode, graphics settings, art style settings, trophies](docs/screenshots/milestone-3.jpg)

</details>

<details><summary>Milestone 2 screenshots</summary>

![Milestone 2 screenshots: Biscuit Row, Galle Face Green, Lotus Tower spiral, Sigiriya, Nine Arch Bridge, Great Wall, Colosseum, Taj Mahal, Christ the Redeemer, Chichen Itza, Petra, garage menu over the live demo](docs/screenshots/milestone-2.jpg)

</details>

<details><summary>Milestone 1 screenshots</summary>

![Milestone 1 screenshots: title screen, tower climb, Petal Twist, Citrus Coil at night, Ribbon Gate in rain, on foot beside the rover](docs/screenshots/milestone-1.jpg)

</details>

## Play it locally

```bash
npm install
npm run dev        # open http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Typecheck and build a static site into `dist/` |
| `npm run preview` | Serve the built site |
| `npm test` | Unit tests (road maths for every chapter, rover and walking physics, notes, missions, profile and shop) |
| `npm run typecheck` | TypeScript strict check |
| `npm start` | Builds the game and the run verifier, then serves **everything** on http://localhost:8787: the game, multiplayer, leaderboard, admin panel and analytics (data is kept in `server/data/`) |
| `npm run server` | Multiplayer relay on `ws://localhost:8787` (rooms of 32). Without it, multiplayer still works between tabs of the same browser |
| `node tools/screenshot.mjs` | With `npm run dev` running: renders districts in headless Chromium into `tools/out/` (`SHOTS="serendib:120:golden:storm"`, `STYLE=realistic`, `QUALITY=ultra`, `MENUS="settings/controls,trophies"`, `PHOTO=1`, `INTRO=1`, `MISSION=…`, `WALK=1`) |
| `node tools/landmarks.mjs <chapter> <count>` | Crane shots of every landmark in a chapter (`STYLE=realistic PRESET=golden`) |
| `node tools/drive-test.mjs` | Presses real keys (menu → play, drive, brake, get out, photo mode, realistic handling, lap wrap) and checks for console errors |
| `node tools/net-test.mjs` | Run from the repo root: starts the relay and checks chat, id rewriting, message filtering, and that speed hacks and teleports are dropped |
| `npm run server` | Builds the run verifier (`npm run build:server`) and starts the relay: multiplayer rooms on `ws://localhost:8787` and the time-trial leaderboard on `http://localhost:8787/leaderboard` |
| `node tools/race-test.mjs` | Run from the repo root: two browser windows join a room over the relay, one starts a live race, both drive the lap, and both must show two finishes verified by server re-simulation |
| `node tools/trial-test.mjs` | Run from the repo root: starts the relay, drives a full time-trial lap in the browser, checks that the server re-simulated and ranked it, and that a faked time is rejected |
| `node tools/brand-test.mjs` | Milestone 9, with `npm run server` and the dev server running: the loading screen, the menu footer, the secret word, a wrong and a right login, the dashboard, a sponsor upload, and the watercolour boards in Harbour Town, the city (and blimp) and on a chapter road. Screenshots go to `tools/out/brand-*.png` |
| `node tools/m8-test.mjs` | Milestone 8: the city as a sketch, painting a district (wash and fireworks), the paper map and a fast travel from it, the night perahera, and the daily brushstrokes screen. Screenshots go to `tools/out/m8-*.png` |
| `node tools/city-test.mjs` | Drives from Harbour Town into Serendib City through the road sign, opens a loot chest, finds a secret pot, lands the "Over the bus" stunt, charges a drift mini-turbo, starts a city mission and opens the mission board. Screenshots go to `tools/out/city-*.png` |
| `node tools/loadtest-relay.mjs --clients 200` | Load-tests a relay you run: fake players in rooms of 8 send 20 updates a second; prints delivery and latency (results in [`docs/13-performance-results.md`](docs/13-performance-results.md)) |
| `node tools/hub-test.mjs` | Drives and walks around Harbour Town with real keys, opens the garage from its ring, resumes, drives through a chapter gate, and checks the touch controls on a phone-sized screen |

Needs a browser with WebGL2 (any current Chrome, Edge, Firefox or Safari).

### Controls

| | Driving | On foot |
| --- | --- | --- |
| Move | **W/S** throttle/brake · **A/D** steer | **WASD** |
| **Space** | Hop | Jump |
| **Shift** | Boost | Sprint |
| **Ctrl** | Drift | Walk slowly |
| **F / E** | Get out (when slow) | Get in (near the rover) |
| **C** | Chase · Low · Drone · Cinema · Cockpit | Third ↔ first person |
| **V** (hold) | Push to talk (voice chat, when on) | Push to talk |
| Mouse | — | Look (click to lock the pointer) |

Also: **M** map (free roam) · **P** photo mode · **.** / **,** gear up / down (realistic handling, manual gearbox) · **Q** drink the selected tonic · **Z** next tonic · **G** wave · **Enter** chat (multiplayer) · **scroll** zoom · **[ ]** field of view · **T** radio · **N** next song · **B** change station · **1–7** time of day · **8** auto day · **9** weather (clear → cloudy → fog → rain → storm) · **H** honk · **R** respawn · **`** or **F2** Studio panel · **U** hide HUD · **Esc** pause. Gamepads work too (stick, RT/LT, A hop, X boost, B drift, Y get in/out).

Every key can be rebound in **Menu → Settings → Controls**. On phones and tablets, touch controls appear on the first touch: a floating stick, GO / BRAKE pedals, HOP, BOOST, DRIFT, E, camera and photo buttons, and drag-to-look.

## Releases and deployment (CI/CD)

Every push to GitHub runs these workflows (`.github/workflows/`):

| Workflow | When | What it does |
| --- | --- | --- |
| **CI** | every push and pull request | Typecheck, 141 unit tests, web and server builds, a live smoke test of the server (game page, branding, a refused admin login, analytics, leaderboard), the desktop shell's security tests, and `npm audit` for the game and the desktop app |
| **CodeQL** | pushes to `main`, pull requests, weekly | GitHub's static security analysis (extended queries) over the game, server and desktop code |
| **Web deploy and previews** | pushes to `main`; pull requests | Publishes the game to GitHub Pages. Every pull request from this repository gets its own preview at `…/previews/pr-<number>/`, linked in a comment and deleted when the pull request closes. Forks never get a write token |
| **Desktop app (Windows)** | every push (and `v*` tags) | Builds **Inkroads-Setup-x.y.z.exe** (installer) and **Inkroads-Portable-x.y.z.exe**, checks the security fuses in the built exe, writes `SHA256SUMS.txt`, and signs build provenance. Download them from the run's **Artifacts**. A tag like `v1.0.0` also creates a **GitHub Release** with the files |
| **Server image** | pushes to `main`, tags | Builds `ghcr.io/lasakaru/paintland` (the one-process server: game + multiplayer + leaderboard + admin + analytics) with an SBOM and provenance |
| **Dependabot** | weekly | Update pull requests for npm (game and desktop), GitHub Actions and the Docker base image |

**One-time setup on GitHub**
1. Settings → Pages → *Deploy from a branch* → `gh-pages` / root (the first `main` deploy creates the branch).
2. If you host the game server, add the repository **variables** `INKROADS_API_BASE` (e.g. `https://play.helao2.com`) and `INKROADS_SERVER_WS` (e.g. `wss://play.helao2.com`). (The older names `PAINTLAND_API_BASE` and `PAINTLAND_SERVER_WS` still work.) The web and desktop builds then use it for the admin panel, branding, sponsors and multiplayer.
3. Optional, recommended: code signing. Buy a Windows code-signing certificate and add the **secrets** `WIN_CSC_LINK` (the .pfx, base64-encoded) and `WIN_CSC_KEY_PASSWORD`. The desktop workflow then signs the exe automatically. Unsigned exes work, but Windows SmartScreen warns "unknown publisher" until they are signed.

**Release a version:** `git tag v1.0.0 && git push origin v1.0.0` publishes the installer, the portable exe and the checksums as a GitHub Release.

**Check a download:** compare `certutil -hashfile Inkroads-Setup-1.0.0.exe SHA256` with `SHA256SUMS.txt`, or run `gh attestation verify Inkroads-Setup-1.0.0.exe -R lasakaru/paintland` to prove it was built by this repository's workflow.

**Where to host:** see the step-by-step **[hosting guide](docs/HOSTING.md)**. It recommends Render for the whole game (the `render.yaml` Blueprint sets it up), explains why Vercel and Netlify can only serve the page and not the multiplayer server, and covers your own VPS.

**Host the server yourself with HTTPS:** the [`deploy/`](deploy/) kit runs the game server behind Caddy, which gets and renews a Let's Encrypt certificate by itself:

```bash
cd deploy
cp .env.example .env          # set DOMAIN, EMAIL and ADMIN_PASSWORD
docker compose up -d
```

Point your domain's DNS at the server and open ports 80 and 443 first. Caddy redirects HTTP to HTTPS and adds HSTS and security headers. The game container is only reachable through Caddy and runs read-only, as a non-root user with no Linux capabilities. Rate limits use the address Caddy saw (`TRUST_PROXY=1`), never a header a player could forge. The served game finds multiplayer on the same host over `wss://`. This was tested end to end with `DOMAIN=localhost` against Caddy's own local certificate authority: HTTPS, the redirect, the headers, the API and `wss://` multiplayer all passed.

**Or just the container:** `docker run -d -p 8787:8787 -v paintland-data:/data -e ADMIN_PASSWORD='a long passphrase' ghcr.io/lasakaru/paintland:main`, behind your own HTTPS proxy (set `TRUST_PROXY=1` if there is exactly one in front).

**How the desktop app is locked down** (`desktop/`):
- The game runs in a sandboxed, context-isolated renderer with no Node.js.
- It is served from a private `app://` scheme out of the ASAR archive, never `file://`, with a strict Content-Security-Policy: no inline or eval'd scripts, no plugins, no framing, no form posts.
- It cannot navigate away, open windows or attach webviews. Links open in the system browser, and only `https:` and `mailto:`.
- Every permission request is refused except pointer lock, fullscreen, copying to the clipboard, and the microphone alone (never the camera) for push-to-talk.
- There is a single instance, no menu and no DevTools in release builds.
- Electron fuses are flipped in the exe: no RunAsNode, no `NODE_OPTIONS`, no `--inspect`, ASAR integrity checking, app loaded only from the ASAR, and cookie encryption on.

## What is new · Book 2, "The Grand Tour"

Long road trips, each a whole country in about ten districts and ten kilometres (a lap is 8–10 minutes). The eight story chapters are Book 1 and haven't changed.

| System | Status | Where |
| --- | --- | --- |
| **Grand Tour · Great Britain** (🇬🇧): 10 km from Edinburgh to Brighton through ten districts: Edinburgh (tenements with crow-stepped gables, red pillar boxes, the castle on its rock), the Highlands (a loch in the fog, heather, Highland cows, a packhorse bridge), the Lake District (fells, a lake, dry-stone walls, sheep, whitewashed farms), York (leaning timber-framed Shambles, Micklegate Bar, the Minster), the Cotswolds (honey-stone and thatched cottages, the village church), Bath (the Royal Crescent, the Roman Baths), Stonehenge on Salisbury Plain, Cornwall (white cottages, fishing boats, a lighthouse), Wales (Caernarfon Castle, red-dragon flags, a chapel in the valley) and Brighton (beach huts, the Palace Pier and helter-skelter, the Royal Pavilion). Each district has its own 48-step tune in a British mode (pipe-march mixolydian, dorian slow airs, a phrygian Stonehenge) | ✅ | `src/world/chapters/britain.ts`, `src/world/dress/britain.ts`, `src/models/LandmarksBritain.ts` |
| **Grand Tour · Japan** (🇯🇵): 9.4 km from Tokyo to Okinawa through ten districts: Tokyo (drive under Asakusa's Thunder Gate, then neon towers, the Shibuya scramble and Tokyo Tower), Mount Fuji over Lake Ashi, Shirakawa-gō (thatched gasshō farmhouses, rice paddies, the Shinkansen on its viaduct), Kyoto (machiya lanes, a torii tunnel with fox guardians, the bamboo grove, the Golden Pavilion, the Yasaka pagoda), Nara (deer everywhere, stone lanterns, the Great Buddha Hall), Osaka (Dōtonbori's canal, neon and giant crab, the castle), Himeji (the White Heron castle over cherry blossom), Miyajima (the torii standing in the sea), Beppu (steaming hot springs, a red bridge) and Okinawa (Ryūkyū houses, shīsā guardians, a white beach). Tunes use Japanese scales (yō, in and Ryūkyū). 8 missions, including the *Ekiben Run* journey | ✅ | `src/world/chapters/japan.ts`, `src/world/dress/japan.ts`, `src/models/LandmarksJapan.ts` |
| **Grand Tour · India** (🇮🇳): about 10 km from Delhi to Kanyakumari: Delhi (drive through India Gate, the Red Fort, auto-rickshaws), Varanasi (ghats, boats and floating diyas on the Ganges), Agra (the Taj Mahal at the end of its garden), Jaipur (Pink City bazaars, the Hawa Mahal, elephants), the Thar (dunes, a camel caravan, Jaisalmer's golden fort), Mumbai (Marine Drive, black-and-yellow taxis, the Gateway of India), Goa (a white baroque church, beach shacks), Kerala (houseboats, Chinese fishing nets, rain), Madurai (painted gopurams, marigold arches) and Kanyakumari (the rock memorials at the southern tip). Tunes follow ragas (Bhairav, Yaman, Kafi, Khamaj). 8 missions, including the *Great Dabba Run* journey | ✅ | `src/world/chapters/india.ts`, `src/world/dress/india.ts`, `src/models/LandmarksIndia.ts` |
| **Grand Tour · China** (🇨🇳): about 10 km from Beijing to Hong Kong: Beijing (drive through Tiananmen, between the Forbidden City's red walls, to the Temple of Heaven), the Great Wall (the road rides on the wall over the ridges and through watchtowers), Xi'an (the Bell Tower and the terracotta army in its pits), Lhasa (the Potala Palace, prayer flags over the road), Chengdu (pandas in the bamboo, a teahouse), Zhangjiajie (stone pillars in the fog), Guilin (karst hills and bamboo rafts on the Li River), Suzhou (white-walled canal houses, moon bridges, lanterns), Shanghai (the Bund facing the Pearl Tower and Shanghai Tower) and Hong Kong (neon towers, trams, junks in Victoria Harbour). Pentatonic tunes. 8 missions, including the *Silk Road Parcel* journey | ✅ | `src/world/chapters/china.ts`, `src/world/dress/china.ts`, `src/models/LandmarksChina.ts` |
| **Grand Tour · Korea** (🇰🇷): about 10 km from Seoul to Jeju: Seoul (drive through Gwanghwamun, hanok lanes, N Seoul Tower on Namsan), Gangnam (towers with giant K-pop screens), Suwon (the Hwaseong fortress wall and Paldalmun), Seoraksan (granite peaks, autumn maples, the bronze Buddha), Andong (thatched Hahoe village and giant masks), Gyeongju (royal tombs, Cheomseongdae, Dabotap), Boseong (green tea hills), Gamcheon (a hillside of painted houses), Haeundae (the beach and the lit Gwangan Bridge) and Jeju (dol hareubang, tangerine groves, Seongsan Ilchulbong). Pentatonic tunes. 8 missions, including the *Kimchi Across the Country* journey | ✅ | `src/world/chapters/korea.ts`, `src/world/dress/korea.ts`, `src/models/LandmarksKorea.ts` |
| **Grand Tour · Germany** (🇩🇪): about 10 km from Berlin to the Alps: Berlin (drive through the Brandenburg Gate, the Reichstag dome, the Fernsehturm), Hamburg (Speicherstadt warehouses on the canals, the Elbphilharmonie), the Autobahn (a wide, straight stretch with 8 boost pads and turning wind turbines), Cologne (the cathedral and the Rhine), the Rhine Valley (castles, vineyards, barges, the Loreley), Rothenburg (timber-framed houses), the Black Forest (firs, farmhouses with cuckoo clocks), Munich (Oktoberfest tents, a maypole, the Frauenkirche), Neuschwanstein, and the Alps (chalets, cows with bells, the Zugspitze). 8 missions, including the *Pretzel Post* journey and an Autobahn race | ✅ | `src/world/chapters/germany.ts`, `src/world/dress/germany.ts`, `src/models/LandmarksGermany.ts` |
| **Grand Tour · Canada** (🇨🇦): about 10 km coast to coast: Québec City (stone houses, the Château Frontenac), Ottawa (Parliament Hill and the Peace Tower), Toronto (the CN Tower over Lake Ontario), Niagara (the Horseshoe Falls and the tour boat in the mist), Algonquin (maples, lakes, canoes, a moose), the Prairies (wheat, grain elevators, a 700 m straight), Banff (the Rockies, a turquoise lake, the Banff Springs hotel), the Icefields Parkway (a glacier), Vancouver (glass towers, totem poles, the Lions Gate Bridge) and the Pacific coast (surf shacks, orcas). 8 missions, including the *Maple Syrup Run* journey | ✅ | `src/world/chapters/canada.ts`, `src/world/dress/canada.ts`, `src/models/LandmarksCanada.ts` |
| **Grand Tour · Australia** (🇦🇺): about 10 km round the continent: Sydney (the Harbour Bridge, the Opera House, ferries), the Blue Mountains (gum trees, koalas, the Three Sisters), Melbourne (trams, Flinders Street Station), the Great Ocean Road (limestone cliffs, the Twelve Apostles), the Outback (red earth, termite mounds, a wind pump, a road train, kangaroos), Uluru at sunset, the Daintree (rainforest, tree ferns, a crocodile), the Great Barrier Reef (coral in the shallows, dive boats), Byron Bay (the lighthouse, surfboards) and the Gold Coast (beach towers, lifesavers). 8 missions, including *The Flying Mailman* journey, plus an **Around the World** trophy for all eight passport stamps | ✅ | `src/world/chapters/australia.ts`, `src/world/dress/australia.ts`, `src/models/LandmarksAustralia.ts` |
| **Serendib City, bigger roads**: the Galle Road (x = 140), the Baseline Road (z = −100) and Marine Drive along the beach are now four-lane avenues with palm-lined medians. A **ring road** (about 5.4 km with the coast highway) now circles the city through new countryside: paddy fields, coconut groves and king-coconut stalls. It is joined to the grid by the Marine Drive coast highway, the Baseline Road and two roads up through the tea hills. It has boost pads on the long straights, its own traffic, and a new mission chain, **Ring Road Rally** (a coast sprint, the northern loop through the hills and a full 5.5 km lap) | ✅ | `src/world/City.ts`, `src/gameplay/CityMissions.ts` |
| **Journey missions**: long multi-stop runs across a whole map. The *Royal Mail Run* calls at York, Bath, Cornwall and Brighton in order. The HUD shows the next stop and how far away it is. 8 Britain missions in all | ✅ | `src/gameplay/Missions.ts` |
| **Mid-lap checkpoints**: on long chapters the game saves quietly every 800 m. **Continue** puts you back at that spot, with a journey in progress restored | ✅ | `src/gameplay/Checkpoint.ts`, `src/core/Game.ts` |
| **Passport stamps**: a lap of a Grand Tour country stamps your passport (+400 ink). Stamps are counted on the chapters screen, and there are two new trophies | ✅ | `src/gameplay/GrandTour.ts`, `src/gameplay/Trophies.ts` |
| **Chapters screen in two books**, and a **✈ Grand Tour** departures board in Harbour Town that opens Book 2 | ✅ | `src/ui/Menu.ts`, `src/world/Hub.ts` |
| **Culling for long routes**: scenery whose copies spread over more than 1.2 km is split into 600 m cells, so only nearby cells are drawn | ✅ | `src/world/Decorator.ts` |

All eight Grand Tour countries are built, and Serendib City has its avenues, coast highway and ring road. Possible next countries: the USA, Norway, New Zealand, Iceland, Italy/France, Morocco and Mexico.

## What was new in milestone 10 · "Lantern Roads"

| System | Status | Where |
| --- | --- | --- |
| **Chapter 4 · Lantern Roads**: 3.6 km through seven districts: a tunnel of vermilion torii at Fushimi Inari, the Arashiyama bamboo grove, a dive to Hạ Long Bay between the karsts, Hội An's lantern street, switchbacks over a Himalayan pass under prayer flags, a barrel roll through Hokusai's Great Wave, and a cherry avenue to the pagoda under Fuji. Each district has its own music, and there are six missions | ✅ | `src/world/chapters/lanterns.ts`, `src/world/dress/lanterns.ts`, `src/models/LandmarksAsia.ts` |
| **Hub 3 · Lantern Village**: a free-roam village with a Hội An shophouse street under silk lanterns, a torii avenue up to the chapter gate, a pagoda cherry garden with a koi pond, a bamboo grove, a chorten, and a waterfront with junks and karsts under Fuji. It has garage, wardrobe, shop and mission board rings, three secrets, three chests, the Lantern leap stunt, boost pads, sponsor boards, two photo subjects and a paper map. A lantern road links it with Harbour Town, and driving between areas arrives at the matching sign | ✅ | `src/world/Village.ts` |
| **Livery painter**: Garage → *Paint a livery* opens a 32 × 16 grid. It has 15 colours and a rubber, a brush in two sizes, fill, six stamps (lotus, star, heart, wave, flame, bolt), mirror painting, undo, and random ideas. The picture appears on both sides of the car as a soft watercolour texture and is saved per vehicle. It is shared as a short `L1.` code, and other players see it too | ✅ | `src/ui/LiveryEditor.ts`, `src/gameplay/Livery.ts` |
| **New vehicles and parts**: a Paper Boat that drives off the quay and floats on the sea (in all three free-roam areas, and it leaps back up onto the quay), a Lantern Balloon that hovers and drifts down slowly after a hop, a Town Bicycle and a Tuk-Tuk Racer. Garage parts for every vehicle: roof rack, kayak and a string of lanterns; gloss, matte, glitter and chrome paint; classic, spoked, whitewall and slick wheels; twin, side and stack exhausts; six engine sounds and six horns (the horn plays when you pick it) | ✅ | `src/models/Vehicles.ts`, `src/audio/VehicleSounds.ts`, `src/gameplay/FreeRoam.ts` |
| **Characters**: an emote wheel (G, or 🙏 on touch) with wave, Ayubowan, cheer, dance, clap, bow, laugh and sit down, seen by other players too; pets that follow you on foot (a paper cat, a little fox, and an origami crane found in loot chests); up to 8 saved outfits; a Sri Lankan outfit pack (osariya, national dress tunic and cap, sari, sarong) with two ready-made outfits; group photos: Photo mode → *Group photo* invites nearby players, who stand beside you with one click, then a 3-2-1 countdown takes the picture | ✅ | `src/models/Human.ts`, `src/models/Pets.ts`, `src/ui/EmoteWheel.ts`, `src/gameplay/Profile.ts` |
| **Accounts (optional)**: Menu → Account to sign in with a name and password (no email). Progress is kept in the cloud and synced every 20 s or on demand; when two devices both changed, you choose which to keep. Friends (request, accept, see who's online and join their room) and clubs (create with a tag, join, club room, owner can remove members). Signed-in names show a ✓ in multiplayer, and a guest using a registered name is shown as "name guest". Passwords are salted scrypt hashes; sign-in tokens are stored hashed; logins lock after 10 wrong tries; 5 new accounts per address per hour. Friends and clubs follow the family settings | ✅ | `server/accounts.mjs`, `src/net/Account.ts`, `src/ui/AccountScreen.ts` |
| **Creativity**: a **road gallery** (Menu → Road gallery): publish roads from the Road Studio, play other players' roads, rate them 1–5 stars (not your own), sort by top/new/this week, search; three reports hide a road until an admin keeps or removes it. A **weekly contest** with a rotating theme: the three best-rated roads of the week win ink. **Mural walls**: two paintable boards in each free-roam area (press E, paint with the livery painter; saved with your progress). **Sticker book**: pages for each area, chapters, the photo hunt and the garage fill in from what you've done; a full page pays 150 ink once | ✅ | `server/gallery.mjs`, `src/ui/GalleryScreen.ts`, `src/world/Murals.ts`, `src/gameplay/Stickers.ts` |
| **Playing together** (Menu → Multiplayer → Play together, in any free-roam area): **convoys** (lead one and everyone in the room is invited; followers who keep within 40 m while moving earn ink, the leader earns per follower), 90-second **drift and stunt contests** with a live leaderboard (scores from others are sanity-capped), and a 3-minute **co-op paint splash**: 40 paint pots appear in the same places for everyone and the team collects them towards a shared target. Contests and paint splashes also work alone; invites from blocked players are ignored. Friends and clubs are in Menu → Account | ✅ | `src/gameplay/Together.ts`, `src/core/Game.ts` |
| **Chapter 5 · Postcards**: the Nile at Giza (date palms, feluccas, the three pyramids and the Sphinx), Santorini (white houses on terraces, blue domes, windmills), Kyoto by night (machiya lanes, lanterns, the Yasaka pagoda, fireflies — always night), Kandy in the rain (the lake, the cloud wall, the Temple of the Tooth) and Ella in the rain (tea hills, the little blue train, the Ella Gap, a waterfall). Districts can now set their own time and weather. Six missions; its gate stands in Serendib City | ✅ | `src/world/chapters/postcards.ts`, `src/world/dress/postcards.ts`, `src/models/LandmarksPostcards.ts` |
| **Chapter 6 · City Lights**: 4.3 km through seven great cities: Paris (Haussmann blocks, café terraces, the Seine, the Arc de Triomphe and the Eiffel Tower), London (the Thames, Big Ben, Tower Bridge, a turning London Eye, red buses and phone boxes), Venice (palazzi on the Grand Canal, gondolas, the Campanile), Amsterdam (canal houses, bicycles, tulip fields and a turning windmill), Barcelona (the Sagrada Família, mosaic benches, palms), Istanbul (the Blue Mosque, the Galata Tower, Bosphorus ferries) and Dubai (dunes, camels, the Burj Khalifa and Burj Al Arab). Hub gate in Serendib City| ✅ | `src/world/chapters/citylights.ts`, `src/world/dress/cities.ts`, `src/models/LandmarksCities.ts` |
| **Chapter 7 · Skylines**: 3.9 km: New York (yellow cabs, Times Square neon, the Empire State Building, the Statue of Liberty), San Francisco (painted ladies on steep hills, a cable car, then straight across the Golden Gate Bridge in the fog), Rio (the Copacabana wave promenade, beach umbrellas, Sugarloaf, Christ the Redeemer), Tokyo by night (the Shibuya crossing, neon signs, vending machines, Tokyo Tower), Singapore at dusk (Marina Bay Sands, the Supertrees, the Merlion) and Sydney (under the Harbour Bridge arch, ferries, the Opera House). Hub gate in Serendib City| ✅ | `src/world/chapters/skylines.ts`, `src/world/dress/cities.ts`, `src/models/LandmarksCities.ts` |
| **Chapter 8 · Island Road Trip**: 3.8 km across Sri Lanka: Colombo (Pettah's red mosque, tuk-tuks, Independence Hall, the Lotus Tower), Kandy on perahera day (decorated elephants by the lake), Nuwara Eliya (hairpins through the tea, the Tudor post office, swan boats), Ella (the Nine Arch Bridge with the blue train, Little Adam's Peak), Yala (red earth, scrub, leopards on the rocks, elephants, peacocks, safari jeeps) and Galle (the fort ramparts, the lighthouse, the clock tower, stilt fishermen). 18 new missions across chapters 6–8 and 8 new trophies (108 in all). Hub gate in Serendib City| ✅ | `src/world/chapters/islandtrip.ts`, `src/world/dress/cities.ts`, `src/models/LandmarksIsland.ts` |
| **Paint the road**: press **L** (rebindable) while driving and the car leaves dabs of watercolour paint behind it: in any chapter or free-roam area, on loops and walls too (each dab lies flat on whatever it is on). Trails stay where they fall: saved on this device per place (up to 1,500 dabs each, the oldest fade first; kept out of the cloud save because they can be large), and shown live to everyone in your multiplayer room, including the end of your trail when someone joins (dabs from blocked players are ignored; batches are checked before they are drawn). Colour: 16 paints or match the car (Settings → Accessibility, which also clears your trails). Trophy *Paint the Road* for 1,000 dabs | ✅ | `src/gameplay/PaintTrail.ts`, `src/core/Game.ts`, `src/net/Net.ts` |
| **Postcards and your own home**: in photo mode press **💌 Postcard** to send the view (a 640×400 JPEG) with a short message to a friend's mailbox, or to your own. In Harbour Town your **house** stands by the harbour gardens: an open-fronted cottage with a **📬 mailbox** at the gate (read postcards, pin up to 6 on your wall, delete) and **🏡 My home** inside (wall and roof colours, which **keepsakes** from the hidden pockets are on show, a trophy shelf with a cup for every few trophies). Signed-in players can **visit friends' homes** and see their pinned postcards. Server: only friends can send each other cards, 20 a day, mailboxes keep the newest 30, pictures must be small real JPEGs, and deleting an account deletes its cards and home. Trophies *Wish You Were Here* and *Neighbourly* | ✅ | `server/mail.mjs`, `src/net/Mail.ts`, `src/ui/HomeScreen.ts`, `src/world/HomePlot.ts`, `src/gameplay/Home.ts` |
| **Weather brush and the weekly photo contest**: in photo mode pick 🌧 rain, 🌸 petals, ✨ fireflies, ❄ snow or 🏮 sky lanterns and drag across the picture to paint that weather into part of the view (held still for the photo, size slider, wipe; cleared when photo mode closes). **🏆 Enter contest** sends the view (960×600 JPEG) with a caption to the **weekly photo contest** (Menu → Photo contest): one entry each a week (a new one replaces it), 3 votes a week and never for yourself, three reports hide an entry. When the week ends the most-voted photo wins and is shown all next week on billboards in **Serendib City and Harbour Town** with the photographer's name. Trophies *Weather Painter* and *On Show* | ✅ | `src/gameplay/SkyBrush.ts`, `server/photos.mjs`, `src/ui/ContestScreen.ts`, `src/brand/BrandBoards.ts` |
| **Festival games** (Menu → Festival games): **Vesak lantern making**: choose an octagon, star or box frame, paper each of the eight panels and the tassels; hang up to 3 and they glow from the front of your home in Harbour Town (60 ink for a new lantern once a day). The **New Year pot game** (*kana mutti bindeema*): blindfolded, walk along the rope (◀ ▶ / A D / buttons), follow the crowd's glow and rising notes as you get warmer, and swing (Space) to break the three pots in five swings, 20 ink a pot (doubled during Avurudu). Trophies *Lantern Maker* and *Pot Breaker* | ✅ | `src/ui/FestivalGames.ts`, `src/world/HomePlot.ts` |
| **Story mode: The Lost Palette** (Menu → Story): Varna, Harbour Town's old painter, lost her eight colours in a storm, one blown into each chapter. Begin the story, follow the clues, and finish a lap of each chapter to bring its colour home: each one fills a well on the palette, pays 150 ink and adds an illustrated page to your journal; all eight unlock the ending (+1,000 ink). The interface is translated into all 24 languages; the story text itself is English for now (like mission texts) and should be translated with the rest of the narrative before release. Trophies *A Splash of Colour* and *The Lost Palette* | ✅ | `src/gameplay/Story.ts`, `src/ui/Menu.ts` |
| **Steam Workshop** (desktop app with Steam): Menu → Steam Workshop lists subscribed **roads** (test drive them) and **liveries** (wear them), and publishes your own road or livery share codes with a title and description. Built on `steamworks.js` (optional: without it or without Steam the screen just says so); items are a checked `item.json` holding a share code, nothing executable. Needs the Steamworks setup in `docs/STEAM_PUBLISHING.md`; untested against real Steam here (mocked in tests) | ✅ code, ⏳ Steam setup | `desktop/steam.cjs`, `desktop/main.cjs`, `desktop/preload.cjs`, `src/ui/WorkshopScreen.ts` |
| **Recorded music: the Inkroads Studio station (109.5)**: a ninth radio station that plays audio files listed in `public/music/manifest.json` through the game's music bus (volume, menu muffling and the T/N/B radio keys all apply), with every track credited (artist and licence) on the credits screen. It now holds a **10-track soundtrack made with ElevenLabs Music** (2 minutes each, instrumental, WebM/Opus 80 kbps, levelled to −16 LUFS): *Inkroads (Main Theme)*, *Serendib Sunshine*, *Misty Tea Hills*, *Lantern Lane*, *Rainy Paris Café*, *Wonders of the World*, *City Skyline Nights*, *Green Countryside*, *Monsoon Nights* and *Perahera Night Parade*. The radio opens on it (B still tunes through the eight live stations). The old engine-rendered placeholders were removed; `tools/render-music.mjs` can still render new ones but rewrites the manifest | ✅ | `src/audio/AudioEngine.ts`, `public/music/`, `docs/MUSIC.md` |
| **Tea Hills (hub 4) and more missions**: a Sri Lankan hill-country town: colonial main street with a clock tower and the Tudor post office, solid tea terraces you can walk between, a tea factory and pickers' huts, a railway station with the little blue train running in and out, a waterfall off the western cliffs, a lakeside with swan boats, a tea-bush stunt ramp, 3 secrets, 3 chests and 6 places. It has all the services, a gate to the Island Road Trip, and a road to Harbour Town (and back). **Free-roam missions went from 12 to 24**: *The Tea Trail* and *The Hill Country Line* in Tea Hills, *Harbour Errands* in Harbour Town and *Lantern Night* in Lantern Village (every town's mission board now shows its own chains, with a button to the chapter missions). Tests check every mission target is reachable | ✅ | `src/world/Hills.ts`, `src/gameplay/CityMissions.ts` |
| **Paper-plane flight**: every free-roam town has a ✈ launch ring with a big paper plane on a stand. Press E and a gust throws you up; then glide with no engine: dive for speed, pull up for height (too slow and it stalls), bank to turn, ride warm-air thermals up, and use a small gust meter (Shift). Fly the town's **10-ring course** against the clock (best time per town, ink, 5 trophies), skim low to grab golden pots, and land gently (or crumple and go back to the ring). Friends in your room see your plane. Tests fly each town's whole course with an autopilot. Honest limits: buildings are obstacles only below roof height (the collision map has no building heights), and friends see the plane level (roll and pitch aren't sent) | ✅ | `src/gameplay/Glider.ts`, `src/models/PaperPlane.ts` |
| **Paint battle**: pink vs teal in any free-roam town (Menu → Multiplayer → Play together → 🎈). For 2 minutes, lob paint balloons (X, left click, RB/RT, or 🎈 on touch). Look up to throw further and follow the landing marker. Balloons splat the ground in your colour; a direct hit sends that player back to their base for 3 seconds. The team that painted more ground wins ink. Your tank refills faster on your own colour. Alone or offline, 5 bots make it 3 v 3; with friends in the room, teams are split evenly (no bots). Every computer simulates each balloon from its throw; throws are checked (rate, speed, starting near the thrower), and players report their own splats. No guns and no damage, on purpose. Honest limits: a player can be hit on one screen and missed on another, so small splats can differ between computers (the host's final count is the one shown), | ✅ | `src/gameplay/PaintBattle.ts` |
| **Character rig**: every character (you, friends, bots, townsfolk) now has a skeleton of standard-named bones: Hips, Spine, Head, Left/RightArm, Left/RightForeArm, Left/RightUpLeg, Left/RightLeg. It also has keyframed three.js `AnimationClip`s (throw, pilot, land and climb) crossfaded over the procedural walk, run, idle and emotes. A clip only moves the bones it keys, so you can throw while running. In use: *pilot* on the paper plane (you and friends), *throw* in paint battles (you and the bots), and *land* after a gentle plane landing. *climb* is ready but nothing in the world uses it yet. The clips bind to `THREE.AnimationMixer` too, and tests check for no pops in crossfades. Honest limit: body parts are rigid pieces on the bones, not a skinned mesh (no bending elbows or cloth), which suits the paper-doll look. Skinned models from Blender or Mixamo with the same bone names would be the next step | ✅ | `src/models/Human.ts`, `src/models/HumanClips.ts` |
| **Calmer, safer, prettier** (this round): chapter buildings no longer stand in the sea (land is tracked; a test builds every chapter); crash and stuck protection (a guarded game loop with safe recovery and a last-resort card, NaN/out-of-world watchdogs, stuck detection, a save backup, and desktop auto-reload); **LUT colour grading** (8 film looks, and your own `.cube` files); **call your car** (it parachutes down in front of you); and **World's End**, a calm floating island under a painted galaxy and Milky Way, with **7 viewpoints** (benches where the camera slowly takes in the view) | ✅ | `src/world/Decorator.ts`, `src/core/Guard.ts`, `src/render/Lut.ts`, `src/gameplay/CarDrop.ts`, `src/world/WorldsEnd.ts` |
| **Campaign, checkpoints and Continue**: the story is now a journey with an end: a prologue (meet Varna in Harbour Town), 8 missions (one colour per chapter, in any order) and a finale at World's End: a narrated ending film with its own score (*The Last Page*), a cinematic camera, Varna's brush painting the eight colours across the sky (it stays there afterwards), fireworks, your name signed in the corner and the credits (Space/Esc skips; see [docs/STORY.md](docs/STORY.md)). Menu → Story shows it as a map. Checkpoints (district starts, town arrivals, places, every 30 s) are saved in the profile (and cloud saves). **Continue** restores the last one even after closing the game, with a paint-splash **✓ Checkpoint!** stamp | ✅ | `src/gameplay/Campaign.ts`, `src/gameplay/Ending.ts`, `src/render/SkyStroke.ts`, `src/gameplay/Checkpoint.ts` |
| **Sound pass**: rushing water near waterfalls and rivers (Tea Hills, World's End, waterfall districts), gusty wind on exposed places and when flying, a calm pad with wind chimes at viewpoints and World's End (the radio steps back), owls at night, tyre rumble with speed, walk/run footsteps (soft on grass, sharp on stone), a paper-slap + arpeggio for checkpoints and a soft chord when you sit down. All synthesised live with Web Audio, no files | ✅ | `src/audio/Ambience.ts`, `src/audio/AudioEngine.ts` |
| **Recorded sound (ElevenLabs)**: 109 recorded sounds in 193 takes (`public/sfx/`, 3.5 MB, WebM/Opus) replace the synthesised effects: car door, loot, secrets, checkpoints, boost, crowd cheers, bumps, the win and fail stings, fireworks, menu clicks, hop/land/thud/whoosh, near and far thunder, gear changes, the paper stamp, the DJ air horn and scratch, fishing (plop, splash, reel), camera and photo shutter, paint-battle throws and splats, tea, cooking, the festival games (pot smash, lantern, paper taps), footsteps (walk/run on hard and soft ground, 4 takes each), all 10 horns and all 9 engines (seamless loops pitched by speed or rpm), wind rush, tyres, rain and tyre screech, and the world beds (sea, leaves, crickets, city, crowd, rushing water, wind, kottu griddle, perahera drums) with birds, the koel, gulls, frogs, owls, wind chimes, far-off horns, animals, laughs and giggles. The radio band's drums are recorded too, the music box notes and the busker's guitar are real samples retuned to the key, a **DJ ident** speaks when you change station (the music ducks under it), townsfolk **say hello** in the local way when you talk to them (*Ayubowan!*, *こんにちは*, *Hello there!*), and the kottu cook calls out. Takes vary at random with slight pitch changes so repeats don't sound identical. Every sound still has its procedural version, which plays until the recording loads or if a browser can't decode WebM/Opus. Honest notes: one-shots were exported as mono 128 kbps previews before encoding; levels were set by measurement and need a listen-through on real speakers | ✅ | `src/audio/Samples.ts`, `src/audio/AudioEngine.ts`, `src/audio/Ambience.ts`, `public/sfx/`, `tests/samples.test.ts` |
| **Festivals and seasons**: Vesak (star lanterns and a lit thorana), Sinhala & Tamil New Year (swing, oil lamps, the pot game, flowering trees) and Diwali (diyas, rangoli, lamp strings) dress the free-roam towns on their days (Vesak and Diwali follow the moon, calculated in the game) or whenever chosen in Settings → Accessibility. Seasons tint leaves and grass (blossom, autumn orange, winter frost) by your calendar, with the southern hemisphere and the tropics handled | ✅ | `src/world/Calendar.ts`, `src/world/FestivalDecor.ts` |
| **More to find and wear**: **20 hidden pockets** (5 in Harbour Town, 5 in Lantern Village, 10 in Serendib City): little scenes off the roads and off the map (a picnic, harbour cats, a lost easel, a stone circle, a message in a bottle, a moss shrine, a hammock…). Each pays 40 ink once and then shows on the map. **108 trophies** (from 30), with progress bars for pockets, all chapters, emotes, murals, stickers, the gallery, contests, convoys, pets, festivals and more. **Radio: 8 stations, 64 tracks**: Paper Kite FM, Harbour Hum, Midnight Ink, Serendib Beat, and new Baila Nights, 8-Bit Brush, Blue Hour Jazz and Monsoon Raga; each track has its own chord progression and arpeggio. **Wardrobe: 131 items** (from 70): 5 hairstyles, 9 hats, 5 glasses, a jacket, waistcoat and kurta, cargo trousers and a long skirt, new eyes, mouths and face details, a flower garland, medal, pearls and tie, a kite, rabana drum, balloons, easel and jetpack, and **10 fabric prints** (stripes, polka dots, gingham, flowers, batik, zigzag, stars, camouflage, tartan, waves) for tops and bottoms. **Garage: 99 items** (from 55): 6 decals, 3 spoilers, 5 underglows, 4 wheels, 2 exhausts, 6 roof loads, 3 engines, 4 horns, and the 10 prints as **car wraps**. Prints follow the model, so they don't slide as you move. There were already 30 named mission givers along the chapters (plus the city mission-chain characters), so the 25-character target was met before this | ✅ | `src/world/Pockets.ts`, `src/gameplay/Trophies.ts`, `src/audio/AudioEngine.ts`, `src/render/PaintMaterial.ts`, `src/models/Human.ts`, `src/models/Vehicles.ts` |
| **Season pass, sponsor challenges and a cosmetic-only shop**: Menu → *Season pass*. Seasons last 8 weeks and have 30 tiers. Season points come from ordinary play (laps, missions, pockets, stunts, photos, races, trophies…), counted from when the season starts. The **free track** gives ink on most tiers and a cosmetic every fifth tier. The **Patron track** gives a cosmetic on every tier and never gives ink. It is unlocked with one-use codes or an admin grant (admin → *Pass & challenges*). There is **no payment provider**: `server/store.mjs` has the single `grant()` hook a payment webhook would call. **Sponsor challenges** are set up by the admin per sponsor ("travel 10 km", "land 20 stunts"…, with ink and an optional cosmetic). Players join them and progress counts from joining; the admin sees how many joined and finished. **Shop**: six featured cosmetics a day at 25 % off. Nothing a pass, code or sponsor gives can be a vehicle or a tonic, and tests enforce this | ✅ | `src/gameplay/SeasonPass.ts`, `src/ui/PassScreen.ts`, `server/store.mjs`, `server/admin.mjs` |
| **Scale and launch**: the relay now **batches** each player's messages (one frame every 40 ms), and rooms can be **sharded** over several relays (`RELAY_SHARDS`; a player on the wrong relay is moved automatically; shard 0 keeps the data). Load test on the 4-core container: **5,000 players on 4 relays, all connected, 100 % delivery, p99 58 ms** (details in `docs/13-performance-results.md`, setup in `docs/HOSTING.md` §7). **Trailer maker** (`npm run trailer`): films a scripted tour frame by frame with title cards and encodes a WebM. **Store art** (`npm run store-art`): press screenshots and Steam/itch capsules in every size. **Press kit** page at `/press/`, and store copy, tags, age-rating answers and a checklist in `docs/STORE_PAGE.md`. **Steam publishing guide** with every field, tag, image size, SteamPipe upload scripts and the release timeline: `docs/STEAM_PUBLISHING.md` (Inkroads is sold as a premium game) | ✅ | `server/shards.mjs`, `tools/loadtest-relay.mjs`, `tools/trailer.mjs`, `tools/store-art.mjs`, `public/press/`, `docs/STORE_PAGE.md` |
| **More character**: 6 eye styles, 5 mouths, face details (freckles, bindi, moustache, beard, festival face paint), accessories (earrings, necklace, flower, bow tie, headphones), a nón lá leaf hat, cat ears, a star wizard hat and a paper parasol. Some are free, some cost ink and some only come from loot chests | ✅ | `src/models/Human.ts`, `src/gameplay/Profile.ts` |
| **Road Studio** (creator tool v1): Main menu → *Road Studio*. Build a road from pieces: straights, bends, climbs, dives, barrel rolls, loops, and scene changes that switch to any of the 28 districts' dressing and music. A map from above shows height, length and warnings. You can test drive it, keep best laps and ghosts per road, and share it as an `R1.` code | ✅ | `src/creator/CustomRoad.ts`, `src/ui/RoadStudio.ts` |
| **Voice chat**: switch it on in the Multiplayer menu, then hold **V** to talk. Players get direct WebRTC audio links, and the relay only passes checked signalling to the one player it is for. The microphone is asked for only when voice is turned on, and it sends nothing unless V is held. Name tags show 🔊 while someone speaks, you can mute anyone, and blocked players are never connected. It is off by default because direct links reveal network addresses, and the setting says so | ✅ | `src/net/Voice.ts`, `server/validate.mjs` |
| **Performance**: when resolution is at its floor and frames are still slow, effects step down one at a time, then come back when there is headroom. Settings → Graphics → *Run benchmark* measures 15 s at High and recommends a preset. The relay load test is in [`docs/13-performance-results.md`](docs/13-performance-results.md) (400 players, 99.9 % delivery, p99 31 ms on the 4-core build container) | ✅ | `src/render/Adaptive.ts`, `src/render/Benchmark.ts`, `tools/loadtest-relay.mjs` |
| **Accessibility**: an axe-core audit of every menu screen and the HUD now reports no violations. Every field has a label, colour swatches have names, selected choices announce themselves, messages are read out, text contrast is at least 4.5 : 1, there is a visible keyboard focus ring, and the game honours reduced motion | ✅ | `src/ui/a11y.ts`, `src/styles/main.css` |
| **Deploy kit**: Docker Compose with Caddy for automatic HTTPS (see *Host the server* above) | ✅ | `deploy/` |

**Tested here:** 235 unit tests (141 at the start of this milestone), including building and dressing a Road Studio road in all 28 styles. Also checked in the browser:

- all seven Chapter 4 districts
- Lantern Village, and travel between all areas
- painting a livery and seeing it on the car
- the new faces
- building and driving a Road Studio road
- the benchmark
- the accessibility audit
- a real two-browser voice call with Chromium's fake microphone: silence until V is held, the speaker heard and shown, then muted

Not tested here: a real GPU (the container renders with SwiftShader) or voice across the internet. Voice uses a public STUN server; set `VITE_STUN` to change or remove it. Networks that block direct connections would need a TURN server.

## What was new in milestone 9 · "Presented by HelaO2"

| System | Status | Where |
| --- | --- | --- |
| **One application**: `npm start` builds the game and serves everything from one Node process on one port: the game itself, multiplayer rooms, the ranked leaderboard, the admin panel API, analytics and uploaded logos. In development, Vite forwards `/api` to the relay (`npm run server`) | ✅ | `server/relay.mjs`, `server/admin.mjs`, `vite.config.ts` |
| **HelaO2 presents**: the loading screen paints the HelaO2 logo in like a watercolour wash (a spreading reveal, rough pigment edges, soft colour blooms), then "presents", then Inkroads | ✅ | `src/ui/Hud.ts`, `src/styles/main.css` |
| **Secret admin panel**: type **kumara** on any menu screen (on touch screens, tap the Inkroads logo 5 times) to open the login. The server checks the email and password against a salted scrypt hash. Wrong attempts are rate-limited, sessions last 12 hours, and the password can be changed in the panel | ✅ | `src/ui/Admin.ts` |
| **Dashboard**: players (all time, today, 7 days, returning), online now and multiplayer rooms, sessions and average length, hours played, 30-day charts of players and hours, sponsor board views and visits with visit rate, plus breakdowns by chapter, area, time by place, language, device, graphics quality, frame rate, missions, trophies and menu link clicks. Exportable as JSON | ✅ | `server/admin.mjs` |
| **Branding and links**: company name, website, loading-screen words, sponsor contact email, company logo upload, how often the company logo appears, "Your brand here" boards on or off, and room size. Buy me a coffee, Fund the game, Become a sponsor and up to 8 more links appear in the main menu's footer | ✅ | `src/ui/Menu.ts` |
| **Sponsors**: upload logos (PNG, JPEG or WebP, shrunk in the browser) with a name, link and weight, and switch them on or off. They appear in the menu footer and on boards in the world | ✅ | `src/ui/Admin.ts` |
| **Logos as watercolour**: every logo is repainted before it goes into the world. White backgrounds are keyed out, pigment thins and granulates, a wet bleed spreads around the shapes, edges darken where paint pools, and it all sits on warm paper with blooms and an inked border. The painted picture then goes through the game's own paint shader (light, shadows, outlines) | ✅ | `src/brand/Watercolour.ts`, `src/render/PaintMaterial.ts` |
| **Boards in the world**: 37 billboards and banners in Serendib City, 6 in Harbour Town and one every ~700 m along every chapter road, plus a paper blimp towing the company banner over the city. Logos are picked at random with the admin's weights. Empty slots say "Your brand here · support@helao2.com". On foot, press **E** at a board to visit the sponsor | ✅ | `src/brand/BrandBoards.ts`, `src/brand/BrandSpots.ts` |
| **Moderation**: recent chat (in memory only), ban and unban player names (banned names cannot join rooms or chat) | ✅ | `server/admin.mjs` |
| **Privacy**: statistics are anonymous (a random id per browser, no names, no IP addresses stored), and players can turn them off in Settings → Accessibility | ✅ | `src/net/Analytics.ts` |

**Admin login.** The email is `lasantha@helao2.com`. The password you chose is stored only as a salted hash, not in plain text. It is short, so please change it in the panel (🔒 Security) before going live. You can also set `ADMIN_EMAIL` and `ADMIN_PASSWORD` when starting the server. The secret word only opens the login page; the server does the real check.

## What was new in milestone 8 · "Colour the City"

| System | Status | Where |
| --- | --- | --- |
| **Colour the City**: Serendib City's 8 districts start as pencil sketches (the paint shader washes them to grey paper inside each district). Finding a district's golden pots, landing its stunts, opening its chests, photographing its sights and finishing missions there paints it in, blotch by blotch. At 60 % the district is restored with a fanfare, fireworks and 300 ink. Driving into a district shows its name and paint bar | ✅ | `src/gameplay/Restoration.ts`, `src/render/PaintMaterial.ts` |
| **Paper map and minimap**: press **M** (or tap the minimap) for a hand-painted map showing districts and their paint, roads, the lake and sea, service rings, stunts, today's chests, found pots, mission targets, other players and the parade. A heading-up minimap sits in the corner and keeps mission targets pinned to its rim. Driving near a named place **discovers** it (+25 ink), and discovered places are fast-travel points (not during timed missions) | ✅ | `src/ui/MapView.ts` |
| **Daily brushstrokes** (Menu → ☀ Today): three small challenges a day, the same for everyone, picked from 12 (drive, drift, mini-turbos, stunts, chests, photos, missions, notes, walking, discoveries, the perahera). Finishing all three grows a streak and opens a chest that gets better every day of the streak | ✅ | `src/gameplay/Challenges.ts` |
| **Photo hunt**: 10 sights across both areas, including the night parade. A photo counts when the sight is near the middle of the frame and in range | ✅ | `src/gameplay/PhotoHunt.ts` |
| **The night perahera**: after dark, a festival procession of three lit elephants in embroidered caparisons, flag bearers, drummers and fire dancers with flaming torches walks a loop of Pettah's streets. Traffic waits for it, and festival drums (davul, thammattama, cymbals) grow louder as you get close. Fireworks go up over it, and riding along for 20 seconds earns the perahera blessing once a night | ✅ | `src/world/Perahera.ts`, `src/audio/AudioEngine.ts` |
| **Online safety**: a chat filter is on by default (it masks insults, including digit swaps and stretched letters). Chat can be set to filtered, unfiltered or off. Other players can be blocked from the multiplayer screen, which hides their chat and avatar. Invite links join the room straight away | ✅ | `src/net/ChatFilter.ts`, `src/ui/Menu.ts` |
| **8 new trophies** for keen eyes, daredevils, streaks, the festival and painting the whole city | ✅ | `src/gameplay/Trophies.ts` |
| Fixes: stunt ramps now aim at reachable landing circles, and loot-only items are no longer given away free with a new profile | ✅ | `src/gameplay/FreeRoam.ts`, `src/gameplay/Profile.ts` |

Every new string is translated into all 24 languages. Place names, mission text and photo-hunt sights are still English data, like the chapter missions.

## What was new in milestone 7 · "Serendib City"

| System | Status | Where |
| --- | --- | --- |
| **Serendib City**: a second, much larger free-roam area, 1.3 × 1.15 km. Reach it from the main menu (🏙 Serendib City) or by driving through the road sign on Harbour Town's east side. It has 7 districts: a skyscraper downtown with the Lotus Tower, an old-town market, a lake park with elephants, a stunt park, suburbs, a beach with a pier and lighthouse, and tea hills topped by a white stupa. The streets have working traffic (cars stop for you and for each other), 28 pedestrians, traffic lights, bus stops, billboards, food carts, market umbrellas, statues and parked cars | ✅ | `src/world/City.ts`, `src/models/CityProps.ts` |
| **More fun to drive**: hold **Ctrl** while turning to drift and charge a mini-turbo, then release to fire it (a super turbo if fully charged; the sparks show the charge). There are boost pads, and 6 named stunt jumps with landing circles, slow motion in the air and a pulled-back camera. Landing a stunt pays ink, more the first time. Bumping into traffic makes a crunch | ✅ | `src/gameplay/FreeRoam.ts`, `src/core/Game.ts` |
| **Secrets and loot**: 25 golden paint pots are hidden across both areas (a 🗝 counter shows found / total), plus 21 loot chests in 4 tiers that refill daily. Chests roll Common, Rare, Epic or Legendary loot, with a reveal card and a sound that grows with rarity. Loot-only items can't be bought | ✅ | `src/gameplay/Loot.ts` |
| **New customisation**: vehicle decals (stripes, polka dots, flames, a chequered flag), a lip spoiler and a big wing, and underglow in 4 colours; crown, helmet and flower-garland hats; capes and wings | ✅ | `src/models/Vehicles.ts`, `src/models/Human.ts`, `src/gameplay/Profile.ts` |
| **Mission chains that flow**: 4 stories with 3 missions each (Tuk-Tuk Tales, The Painter's Palette, Stunt School, City Secrets). Each one unlocks the next. Steps can be: drive somewhere, collect, checkpoints against the clock, timed delivery, land a stunt, take a photo, or go on foot. Glowing beacons, a compass arrow with distance, and an objective card guide you. Start missions from the city mission board ring or Menu | ✅ | `src/gameplay/CityMissions.ts` |
| **Soundscape**: layered nature sounds that follow where you are. Waves near the coast, wind in the leaves and birdsong (4 species) in parks and hills, gulls at the beach, crickets and frogs at night, a city hum and distant horns downtown. A new station, 101.4 Serendib Beat (hand drums and marimba), joins the others. Music ducks and opens with speed and when paused. The engine has a sub layer and intake roar, tyres screech in drifts, and there are sounds for doors, boosts, checkpoints, loot, secrets, stunt cheers, fanfares and menu clicks. An **Ambience** volume slider is in Settings → Audio | ✅ | `src/audio/Ambience.ts`, `src/audio/AudioEngine.ts` |
| Multiplayer works in the city (the validator knows the city bounds), and every new string is translated into all 24 languages | ✅ | `server/validate.mjs`, `src/core/locales/` |

## What was new in milestone 6 · "Around the world"

| System | Status | Where |
| --- | --- | --- |
| **24 languages**: English, 简体中文, हिन्दी, Español, العربية, Français, বাংলা, Português, Русский, اردو, Bahasa Indonesia, Deutsch, 日本語, Türkçe, 한국어, Tiếng Việt, Italiano, فارسی, Polski, Nederlands, ไทย, Kiswahili, தமிழ், සිංහල. Each language is its own file, loaded only when chosen. The game detects the browser's language, and a picker (each language named in its own script) is on the splash screen, the main menu and Settings | ✅ | `src/core/i18n.ts`, `src/core/locales/` |
| **Right-to-left** layout for Arabic, Urdu and Persian: the page direction flips and the menu moves to the right-hand side | ✅ | `src/styles/main.css` |
| **Fonts for every script**: Noto for Latin/Cyrillic, Devanagari, Bengali, Arabic, Thai, Sinhala, Tamil and CJK, with regional Han glyphs for Japanese and Korean. Fonts are split by unicode-range, so only the pieces in use are downloaded | ✅ | `src/main.ts` |
| **Live multiplayer races** (Menu → 🏁 Live race): anyone in a room starts a race and every player gets the same chapter and a synced countdown. Your live position shows while you drive, and finishes are re-simulated by the server and marked ✓ verified on a shared results board | ✅ | `src/core/Game.ts`, `src/net/Net.ts`, `server/relay.mjs` |

All translations are first drafts and need review by native speakers before release. Tests check that every language covers every string with the same placeholders and key letters.

## What was new in milestone 5 · "On the board"

| System | Status | Where |
| --- | --- | --- |
| **Ranked time trials** (Menu → ⏱ Time trials): one lap from a standing start with no traffic or tonics. Every input is recorded at 60 Hz (4 bytes a step). The server **replays the run through the same simulation** and ranks the time only if the replay matches, so faked times, edited inputs and speed hacks are rejected. Each chapter has a board per handling model, alongside your local bests and ghost | ✅ | `src/gameplay/TrialSim.ts`, `src/server/verify.ts`, `server/relay.mjs`, `src/net/Leaderboard.ts` |
| **Multiplayer in Harbour Town**: players in the same room see each other's cars and characters driving and walking around the hub, with name tags, chat and waves | ✅ | `src/net/RemotePlayers.ts`, `src/core/Game.ts` |
| **Languages: English, සිංහල (Sinhala), தமிழ் (Tamil)**, chosen on the splash screen, the main menu or Settings → Accessibility. Detected from the browser on first run. Menus, prompts, tips, hub labels and trial messages are translated; district names and poems are still English | ✅ | `src/core/i18n.ts` |

The Sinhala and Tamil text is a first draft and should be reviewed by native speakers before release.

## What was new in milestone 4 · "Home port"

| System | Status | Where |
| --- | --- | --- |
| **Harbour Town**, a free-roam hub (Menu → ⚓ Harbour Town). Drive or walk anywhere: a cobbled plaza with a fountain, two avenues of shops and houses, cafés and gardens, a harbour with boats, a pier and a lighthouse, and townsfolk who stroll and wave | ✅ | `src/world/Hub.ts` |
| **Free-roam physics**: a car with bicycle-model steering, slip, hops and wall bumps, and a walker with camera-relative movement that slides along walls. This is the "free driving" mode that complements ribbon driving | ✅ | `src/gameplay/FreeRoam.ts` |
| **Hub services**: glowing rings for the Garage, Wardrobe, Shop, Mission board and Trophy hall. Press E to open them, and Resume brings you back where you stood. **Painted gates** to each chapter: drive through one to start that chapter | ✅ | `src/world/Hub.ts`, `src/core/Game.ts` |
| **Touch controls** for phones and tablets, with a HUD layout adjusted for small screens | ✅ | `src/ui/TouchControls.ts` |
| **Onboarding tips**: short, one-time hints for driving, notes, hopping, boost, gravity, walking and settings, worded for keyboard or touch | ✅ | `Game.onboarding` |
| **Graphics reset recovery**: if the browser drops the WebGL context, the game saves the profile, shows a notice, and reloads when the context comes back | ✅ | `src/core/Game.ts` |
| **Multiplayer validation** (server and client): speed, position, teleport and NaN checks, chat and name cleaning, and strikes that drop repeat offenders | ✅ | `server/validate.mjs`, `server/relay.mjs`, `src/net/Net.ts` |
| **Determinism tests**: the same inputs give bit-identical rover results, in arcade and realistic handling. Ghosts and future server re-simulation of races depend on this | ✅ | `tests/milestone4.test.ts` |

## What was new in milestone 3 · "Real light"

| System | Status | Where |
| --- | --- | --- |
| **Art style: Watercolour ↔ Illustrated ↔ Realistic**, and a Realism slider that blends between them. The realistic look has smooth normals on round shapes, sun, sky and ground lighting, specular highlights and sky reflections, glass and car paint, wet roads that mirror the sky in rain, headlights after dark, HDR, ambient occlusion, sun shafts, height fog with a sun-tinted haze, filmic tone mapping, vignette, FXAA and cinematic depth of field. It also has a physically lit sky with silver-lined clouds and a sea with waves, Fresnel reflections and a sun glint | ✅ | `src/render/` |
| **Graphics quality: Low / Medium / High / Ultra / Custom**, detected for the device on first run. Settings: render scale, auto-balance to 60 fps, pixel ratio, FXAA, frame cap, draw distance, shadows (off to 4096², distance, soft edges), ambient occlusion, bloom, sun shafts, HDR. Live fps and draw-call readout | ✅ | `src/render/StudioSettings.ts`, Settings → Graphics |
| **Settings screen** with tabs for Graphics, Look, Controls, Driving, Audio and Accessibility | ✅ | `src/ui/Menu.ts` |
| **Controls:** rebind any action (press a key), mouse and stick sensitivity, invert Y, stick deadzone, gamepad vibration | ✅ | `src/core/Input.ts` |
| **Realistic handling:** a 6-speed automatic or manual gearbox with rpm and a torque curve, air drag and engine braking, less steering at speed, and tyres that slide past their grip. Also steering sensitivity, smoothing and lane assist, auto-cruise on or off, km/h or mph. Engine sound follows rpm; gear and rpm show on the speed card | ✅ | `src/gameplay/RoverController.ts`, `src/core/Options.ts` |
| **Weather:** clear, cloudy, fog, rain and storm, with lightning flashes and rolling thunder. Can change by itself | ✅ | `src/world/Environment.ts` |
| **Photo mode (P):** frozen world, free camera, field of view, roll, auto or manual focus, background blur, time, weather, exposure and realism. Saves a PNG at 1×, 2× or 4K | ✅ | `src/ui/PhotoMode.ts` |
| **Ghosts:** your best clean lap per chapter is saved and raced as a see-through car | ✅ | `src/gameplay/Ghost.ts` |
| **Trophies:** 22 trophies with progress bars, ink rewards and lifetime stats (distance, air time, top speed, time upside down…) | ✅ | `src/gameplay/Trophies.ts`, Menu → Trophies |
| **Particles:** tyre smoke, dust on earth roads, rain spray, sparks, boost exhaust, confetti and fireflies. **Birds** circle overhead by day and bats by night | ✅ | `src/render/Particles.ts`, `src/world/Wildlife.ts` |
| **Accessibility:** colour-vision assist (protan, deutan, tritan), HUD size, reduced motion, calm lighting | ✅ | Settings → Accessibility |

## What was new in milestone 2 · "Serendib and the Wonders"

| System | Status | Where |
| --- | --- | --- |
| **Three chapters** chosen from the menu: *The Sketch* (8 districts), *Serendib*, a Sri Lanka chapter (Galle Face Green, Lotus Tower Spiral, Sigiriya Lion Rock, Ella Tea Hills, Nine Arch Bridge with a moving blue train, Mirissa Palms), and *Wonders of the Sketchbook* (Great Wall, Colosseum, Taj Mahal, Machu Picchu, Christ the Redeemer on Corcovado, Chichen Itza, Petra) | ✅ | `src/world/chapters/`, `src/world/dress/` |
| Landmark models: Lotus Tower, Sigiriya with lion paws and a fresco pocket, Nine Arch Bridge, train, stupa, elephant, tuk-tuk, oruwa boat, kites, tea factory, Great Wall with watchtowers, Colosseum arcades, Taj Mahal and Mughal garden, Inca terraces and llamas, the Redeemer, El Castillo, the Treasury, camels | ✅ | `src/models/Landmarks*.ts` |
| More detailed world: five house styles with hip roofs, shutters, balconies, awnings and doors; branching trees with fruit and pots; palms; street props (bikes, scooters, bins, fountains, café tables, cats, bunting); themed hills (tea, jungle, rock, sandstone, snow); richer clouds | ✅ | `src/models/` |
| Road paving styles drawn in the shader (slabs, cobbles, asphalt, stone, planks, earth) with manholes and chalk doodles; brick, tile, plank, stone, leaf, tea, thatch, grass, sandstone and marble surface patterns | ✅ | `src/render/PaintMaterial.ts` |
| Game menu over a live gameplay background: an autopilot demo filmed by a cinematic director (chase, orbit, flyby, drone and landmark crane shots). First launch plays a letterboxed story intro with subtitles | ✅ | `src/ui/Menu.ts`, `src/camera/Director.ts`, `src/gameplay/Autopilot.ts` |
| Character wardrobe: 8 hair styles, 5 tops including sari, 4 bottoms including sarong, 6 hats, glasses, back items, colours and height, with a turntable preview | ✅ | `src/models/Human.ts`, Wardrobe screen |
| Garage: 6 vehicles (rover, tuk-tuk, coupé, buggy, van, scooter), each with its own handling, plus body and trim paint | ✅ | `src/models/Vehicles.ts` |
| Inventory and shop: ink currency, catalogue of vehicles, clothes and tonics, a tonic bag, a saved profile | ✅ | `src/gameplay/Profile.ts` |
| 18 missions (6 per chapter) from pedestrians with a "!": note runs, phrase seals, split times, air time, timed deliveries, landmark visits, races against a rival, stamp hunts, boost challenges | ✅ | `src/gameplay/Missions.ts` |
| A living world: pedestrians who wave, AI traffic you can bump into, race rivals | ✅ | `src/gameplay/Population.ts` |
| Multiplayer: join a room by name, see other players' vehicles and characters with name tags, chat, wave. Works across browser tabs with no server, or across machines through the relay | ✅ | `src/net/`, `server/relay.mjs` |

## What was built in milestone 1 · "The Sketch"

| System | Status | Where |
| --- | --- | --- |
| Watercolour renderer: toon + coloured shadows, ink lines with line boil, Kuwahara colour bleed, pigment edge darkening, wet edges, granulation, paper, glow, torn sketchbook border, rain, speed lines | ✅ | `src/render/` |
| Studio panel with every art value live, 8 vibe presets, auto resolution | ✅ | `src/ui/Studio.ts`, `src/render/StudioSettings.ts` |
| Ribbon road engine: turtle track builder with exact up vectors, 0.5 m lookup table, chunked procedural road mesh | ✅ | `src/road/` |
| Chapter 1 route: 8 districts, 3 km — town street, tower climb, ceiling street, corkscrew, drop, spiral over the sea, loop, twist | ✅ | `src/world/chapters/sketch.ts`, `src/world/Districts.ts` |
| Road-gravity rover: throttle, brake, cruise floor, drift, hop, boost, kerbs, ramps, speed pads | ✅ | `src/gameplay/RoverController.ts` |
| On-foot human: walk / jog / sprint / jump on road gravity (walls and ceilings too), get in and out of the rover | ✅ | `src/gameplay/HumanController.ts` |
| Cameras: chase, low, drone, cinema, cockpit, third person, first person, title orbit — with collision and a water clamp | ✅ | `src/camera/CameraRig.ts` |
| Procedural models: rover (3 roof loads), character (4 hair styles, hats, outfits), houses, towers, stalls, kiosks, trees, lamps, flower arches, bunting, lighthouse, islands, clouds, crayons | ✅ | `src/models/` |
| Seeded district dressing in the road frame (houses hang upside down on the ceiling automatically) | ✅ | `src/world/Decorator.ts` |
| Notes from melodies, beat-quantised music box, phrases and the Songbook, tonics with drawbacks, crates, time trial with splits | ✅ | `src/gameplay/Collectibles.ts`, `src/core/Game.ts` |
| Procedural radio (3 stations in the district's key and tempo), engine, wind, rain, SFX | ✅ | `src/audio/AudioEngine.ts` |
| Time of day (7 presets + auto) and rain | ✅ | `src/world/Environment.ts` |
| HUD and menus as paper cards: title, intro, pause, controls, radio, Songbook, speed card with gravity compass | ✅ | `src/ui/` |
| More hubs (one per chapter), live head-to-head races, commissioned music, hand-made model pass, more languages and translated district text | ⏳ next milestones | see [docs/12](docs/12-production-plan.md) |

## How to read this

| # | Document | What's inside |
| --- | --- | --- |
| 01 | [Reference analysis](docs/01-reference-analysis.md) | A second-by-second breakdown of the reference gameplay video, a HUD teardown, the systems it reveals, and the bugs we must avoid |
| 02 | [Vision and pillars](docs/02-vision-and-pillars.md) | Pitch, design pillars, audience, game modes, what "AAA" means for a browser game, non-goals |
| 03 | [Art direction and watercolour renderer](docs/03-art-direction-watercolor.md) | Visual rules, palette, the render pass chain, every Studio slider, vibe presets, time of day, weather |
| 04 | [World and level design](docs/04-world-and-level-design.md) | Chapters, districts, walkable hubs, the spline road system, level rules, NPCs, prop kit, streaming |
| 05 | [Player controllers](docs/05-player-controllers.md) | Pawn system, gravity service, human character (first and third person), rover (ribbon and free driving), camera system, full control bindings |
| 06 | [Gameplay systems](docs/06-gameplay-systems.md) | Notes and Songbook, tonics (buff + drawback), scoring, time trial, rule modifiers, progression, on-foot activities, story |
| 07 | [Audio and music](docs/07-audio-and-music.md) | Audio layers, adaptive music, beat quantisation, radio, spatial audio, mixing |
| 08 | [Customisation and creation](docs/08-customization-and-creation.md) | Character creator, garage, Studio panel, every setting, accessibility, photo mode, road/track creator, saves |
| 09 | [Multiplayer and online](docs/09-multiplayer.md) | Modes, server architecture, netcode, parties, matchmaking, ghosts, anti-cheat, safety, scaling |
| 10 | [UI, UX and HUD](docs/10-ui-ux-hud.md) | Screen flow, driving and on-foot HUD, menus, touch layout, localisation, onboarding |
| 11 | [Technical architecture](docs/11-technical-architecture.md) | Stack, module map, frame budgets, quality tiers, asset pipeline, streaming, determinism, testing, deployment |
| 12 | [Production plan](docs/12-production-plan.md) | Phases and milestones, team, content targets, risks, KPIs, release checklist, legal, first 30 days |

Reference material:
- [`docs/reference/frames/`](docs/reference/frames/) — contact sheets from the reference video (1 frame per second, 6 frames per sheet) and full-resolution HUD frames.
- [`docs/reference/original-build-plan.md`](docs/reference/original-build-plan.md) — the first build plan this guide expands on.

## The short version

1. **Look:** simple low-poly toon models + screen passes (ink lines, Kuwahara colour bleed, edge darkening, paper grain, torn border). Every value is a live slider.
2. **Road:** one spline per route with an up-vector per point; gravity follows the road, so walls, ceilings and loops just work.
3. **Controllers:** one pawn system — a human character (first/third person) and a rover (ribbon driving on routes, free driving in hubs) — sharing input, gravity and cameras.
4. **Music:** notes on the road are a melody; each pickup plays on the beat; phrases fill a Songbook; the radio is the backing band.
5. **Toys:** time of day, weather, vibes, rules, camera, character, car — all changeable at any time.
6. **Together:** authoritative room servers with a shared deterministic sim; hubs for 32, races for 8, ghosts and daily boards for everyone.
7. **Order:** look test → road and rover → music → on foot → vertical slice → multiplayer → alpha → beta → 1.0 → seasons.

## Status

| Area | Status |
| --- | --- |
| Design documentation | ✅ Complete (v1) |
| Phase 0 · Look test | ✅ Done |
| Phase 1 · Road and rover | ✅ Done |
| Phase 2 · Music core | ✅ Done (procedural radio; commissioned music later) |
| Phase 3 · On-foot prototype | ✅ Done on ribbon roads (hubs next) |
| Phase 4 · Vertical slice | ✅ 4 chapters (28 districts), 3 hubs, menus, deep customisation (livery painter, faces, accessories), missions |
| Phase 5 · Multiplayer | ✅ Tab and relay rooms, hub multiplayer, peer interpolation, chat, ghosts, server-side validation, determinism tests, leaderboards verified by re-simulation |
| Phase 6 · Alpha systems | 🚧 Photo mode, trophies, full settings, accessibility v1, quality tiers, Hub 1 (Harbour Town), Hub 2 (Serendib City: open world, loot, secrets, mission chains, stunts, Colour the City, map, perahera), daily challenges, chat safety, soundscape, touch controls, onboarding, 24 languages, Hub 3 (Lantern Village), Road Studio, voice chat, adaptive quality and benchmark, accessibility audit and HTTPS deploy kit done; closed alpha next |
