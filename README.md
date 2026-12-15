# Grand Theft Auto: Ann Arbor (`GTA: A2`)

A browser-based 3D open-world action driving game built with Three.js and WebAudio, set across a stylized map of Ann Arbor and the University of Michigan.

**Play Online (GitHub Pages):** https://mdp93.github.io/gta-ann-arbor/

## Quick Start

Or run locally with the included multi-threaded Python 3 HTTP/1.1 server (no `npm` or build step required):

```bash
git clone https://github.com/mdp93/gta-ann-arbor.git
cd gta-ann-arbor
python3 server.py
```

Then open **http://127.0.0.1:8080** in your browser and click **HIT THE STREETS**.

## Controls

| Key | Action |
| --- | --- |
| `W A S D` / `Arrow Keys` | Walk / Steer & Accelerate / Brake |
| `F` or `Enter` | **Carjack** any traffic vehicle / Enter parked vehicle / Exit vehicle |
| `Space` | Jump (on foot) / **Handbrake Drift** (driving) |
| `Shift` | Sprint (on foot) / **Nitro Boost** (driving) |
| `Left Click` or `J` | Attack / Fire equipped weapon (on foot — start unarmed with `Fists` and find weapons across the city!) |
| `Q` / `E` | **Look Left / Look Right** from vehicle (`Q + E` or `B` for **Rearview**) / Cycle unlocked weapons on foot |
| `1`–`7` | Direct select unlocked weapon (`Fists`, `Yost Hockey Stick`, `9mm Pistol`, `Sawed-Off Shotgun`, `Rapid SMG`, `Assault Carbine`, `Rocket Launcher`) |
| `C` | Switch Camera View (`Dynamic Chase Cam`, `Low Action Cam`, `Hood Driver Cam`) |
| `T` | Cycle Time-of-Day PBR Lighting (`Golden Hour`, `Clear Midday`, `Twilight Neon`) |
| `Y` | Cycle **Ann Arbor Weather & Seasons** (`Clear Day`, `Autumn Game-Day`, `Winter Blizzard` + Snowplows, `Night Rainstorm`) |
| `G` | **Enter Shop / Safehouse / Custom Auto Garage** (Zingerman's, Fleetwood Diner, Pizza House, M-Den Outfits, Maize 'n' Spray Customs, West Quad, Huron Towers, Tower Plaza) |
| `R` | Cycle Ann Arbor Synth Radio Stations (`WCBN 88.3`, `State St 107.1`, `Big House Brass`, `Off`) |
| `H` | Honk Horn / Chirp Police Siren |
| `M` | Open Full-Screen Ann Arbor GPS Map |

## Districts & Landmarks

- **State Street, Ingalls Mall & Central Campus**: The Diag & Bronze Block `'M'`, North Quad (10-story brick & limestone tower + Romanesque stone arch), Rackham Graduate School & Ingalls Mall Cooley Fountain, Power Center, State Theatre, Michigan Theater, walkable glass-vaulted Nickels Arcade, Literati Bookstore (public typewriter), M-Den Flagship & Ashley's Pub, Bivouac, Graffiti Alley, Burton Memorial Tower, Angell Hall, Kelsey Museum, UM Museum of Art (UMMA & red *Orion* sculpture), Hill Auditorium, Hatcher Library, Michigan Union & Regents' Plaza's spinning black Cube (*Endover*), Tower Plaza, Law Quad, Ross Business, and Rick's American Cafe.
- **Michigan Medicine & Nichols Arboretum (The Arb)**: University Hospital (with spinning **Survival Flight** helicopter on the rooftop helipad), C.S. Mott Children's Hospital, Frankel Cardiovascular Center & elevated **glass hospital skybridge** over E Medical Center Dr, Rogel Cancer Center, Kahn Health Care Pavilion, Couzens Hall, School of Nursing, and **The Arb** — featuring the Washington Heights timber gatehouse, **144-blossom Peony Garden** & pergola, meandering limestone trails, rolling glacial hills, Dow Prairie council-ring amphitheater, Overlook Gazebo, and Huron River pier.
- **Huron River, Huron Towers & Expanded North Campus**: Cross the Broadway Bridge or Fuller Rd Bridge to the twin 14-story **Huron Towers** riverfront balcony high-rises on Fuller Ct, Earl V. Moore School of Music & pond, Pierpont Commons, Duderstadt Center, Lurie Bell Tower, Beyster / EECS Building, G.G. Brown Mechanical Engineering, FXB Aerospace, Ford Motor Company Robotics Building (with outdoor M-Bot test pad), Stamps Art & Design / Taubman Architecture sawtooth studios, Bursley Residence Hall, and NCRC.
- **Kerrytown, Amtrak Station & Dense Downtown Main / Ashley St**: Ann Arbor Amtrak Station (`325 Depot St`, boarding platform & parked P42 Genesis locomotive + Amfleet consist), The Gandy Dancer (1886 stone depot & Wolverine coach), Argo Canoe Livery, Zingerman's Delicatessen & courtyard tent, Kerrytown Market & open-air Farmers Market stalls, Hands-On Museum (1882 Firehouse No. 1), Detroit St Filling Station, Braun Court, First National 10-story Art-Deco skyscraper, Shinola street-clock block & The Ark, Fleetwood 1949 chrome diner, Bill's Beer Garden, Washtenaw Dairy on Ashley St, AADL Downtown Library & Blake Transit Center, paved city blocks & brick alleys, and 42 Main & Ashley storefronts.
- **Stadium District**: Drive straight down the Hoover or Stadium Blvd tunnels onto the **50-yard line of The Big House (Michigan Stadium)** next to Crisler Center & Yost Ice Arena, or clear your wanted stars at **Maize 'n' Spray**.

## Hidden Weapons & GTA Hidden Packages

- **18 Hidden Weapon Stashes**: You begin unarmed (`Fists` only). Explore back alleys, train platforms, tunnels, arcades, docks, and courtyards to discover and pick up 6 distinct 3D weapons (`Yost Hockey Stick`, `9mm Pistol`, `5-Pellet Sawed-Off Shotgun`, `Rapid SMG`, `Assault Carbine`, and `Rocket Launcher`).
- **20 Hidden Packages (`PACKAGES: 0 / 20`)**: Collect 20 jade-and-gold Block `'M'` contraband packages hidden across every Ann Arbor district for **\$750 cash + armor** each, plus escalating **milestone jackpots every 5 packages** (up to **+\$20,000** & full arsenal unlock at `20 / 20`).
- **10 Unique Stunt Jumps (`STUNTS: 0 / 10`)**: Launch off 10 citywide stunt ramps in **0.38x GTA slow-motion cinematic camera** for **+\$1,500** per unique jump and a **+\$15,000** finale bonus.
- **Shops, Custom Tuning, Buyable Safehouses & Auto-Save (`[G]`)**: Eat at **Zingerman's**, **Fleetwood Diner**, and **Pizza House** for health/max-HP/sprint buffs; buy 6 Wolverine outfits (including the **3D Winged Football Helmet**) at **The M-Den**; customize car clearcoat paint, winged-helmet racing livery, Stage-2 Twin-Turbo, and Heavy Armor at **Maize 'n' Spray**; and buy penthouses with persistent **Personal Car Garages** at **Huron Towers** and **Tower Plaza** saved automatically to `localStorage`.

## Campaign Missions

1. **`[Z]` The Zingerman's Reuben Heist** *(Kerrytown)* — Hijack an armored catering van of #28 Reubens, lose AAPD pursuit, and deliver behind the Law Quad.
2. **`[B]` Buckeye Sabotage** *(Michigan Union)* — Hunt down and wreck 3 Scarlet-and-Gray rival muscle cars tearing across Ann Arbor.
3. **`[M]` Grand Theft Blue Bus** *(North Campus)* — Commandere a UM Commuter Blue Bus and race across the Huron River to pick up stranded EECS exam takers under police pursuit.
4. **`[E]` Autograder Blackout** *(The Diag Block 'M')* — Raid North Campus for an encrypted autograder server, survive a 3-star manhunt, and drop it off behind Rick's.
5. **`[S]` Turf War at The Big House** *(Michigan Theater)* — Storm onto the 50-yard line of Michigan Stadium, hijack the Stadium VIP Limo, and break out through a 4-star SWAT blockade to The Arb Overlook.
