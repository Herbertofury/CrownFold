# CrownFold: classic RTS campaigns and engine reuse

CrownFold is a standalone Rust-first RTS, not a launcher for separate games. The goal is to play complete classic campaigns within CrownFold, while retaining original CrownFold modes where useful and letting classic commanders and generals participate in new CrownFold modes. This is a roadmap, not a claim of implemented compatibility. The existing browser vertical slice and its saves remain intact.

## First campaign targets

1. **Command & Conquer: Tiberian Dawn** — full campaign progression and mission objectives, including the faction split.
2. **Command & Conquer: Red Alert** — full campaign progression and mission objectives, preserving its distinct rules and factions.
3. **Command & Conquer: Generals and Zero Hour** — full campaigns and commander identities; qualify Generals Challenge separately rather than treating skirmish as campaign completion.
4. **Later coverage** — Tiberian Sun / Firestorm and Red Alert 2 / Yuri’s Revenge. Expand across other classic entries after the source and content inventory is verified.

Use one in-game campaign browser, separate per-campaign saves and unlocks, and a commander roster for CrownFold’s own modes. Selecting a commander or another campaign must not overwrite unrelated campaign progress. Where cross-era or cross-title commanders appear in CrownFold’s own modes, keep those rules separate from faithful original campaign play.

## Existing code to evaluate first

Prefer a reusable, licensed implementation over rebuilding an importer, simulation subsystem, or tool. A link here is a research candidate, not a dependency selection or a statement that its full campaign works.

| Game or layer | Candidate | Best use and caveat |
| --- | --- | --- |
| Tiberian Dawn | [EA original source](https://github.com/electronicarts/CnC_Tiberian_Dawn) | Primary game and mission behavior reference. EA notes that this release lacks core engine libraries and is not fully buildable as-is. |
| Red Alert | [EA original source](https://github.com/electronicarts/CnC_Red_Alert) | Primary game and mission behavior reference; includes engine material relevant to the first-generation releases. |
| Tiberian Dawn / Red Alert Remastered | [EA Remastered Collection source](https://github.com/electronicarts/CnC_Remastered_Collection) | Official gameplay libraries and map editor. It is not the entire remaster or its redistributable commercial assets. |
| Tiberian Dawn / Red Alert | [Vanilla Conquer](https://github.com/TheAssemblyArmada/Vanilla-Conquer) | First choice to evaluate for a faithful portable first-generation base and an executable behavior comparator. |
| Tiberian Dawn / Red Alert / Dune 2000 | [OpenRA](https://github.com/OpenRA/OpenRA) | Mature C# engine and strong data-driven mod, mission and map tooling reference. Its gameplay choices are not automatically original-game parity. |
| Red Alert | [Chronoshift](https://github.com/TheAssemblyArmada/Chronoshift) | C++ reimplementation reference; verify standalone completeness and original runtime requirements. |
| Red Alert–style Rust / browser | [WebRA](https://github.com/SherinBloemendaal/webra) | Rust/Wasm and WebGPU architecture reference. Do not assume complete original campaigns. |
| C&C–compatible Rust design | [Iron Curtain engine ecosystem](https://github.com/iron-curtain-engine) and [design docs](https://github.com/iron-curtain-engine/iron-curtain-design-docs) | Review reusable crates and design choices separately. Design docs are not shipped compatibility. |
| Generals / Zero Hour | [EA original source](https://github.com/electronicarts/CnC_Generals_Zero_Hour) | Primary source for both games. Audit missing dependencies and distinguish engine source from game assets. |
| Generals / Zero Hour | [Thyme](https://github.com/TheAssemblyArmada/Thyme) and [SuperThyme](https://github.com/TheSuperHackers/SuperThyme) | C++ reimplementation and related fork. Pin the branch and determine which original runtime pieces still matter. |
| Generals / Zero Hour | [OpenSAGE](https://github.com/OpenSAGE/OpenSAGE) | C# SAGE reimplementation. Prioritize archive, map and mission-format references and assess campaign behavior separately. |
| Zero Hour | [Zero Hour Reforged](https://github.com/Zhenyokoff/CnCGeneralsZH-Reforged) | EA-source modernization reference for renderer, AI and mod tooling. Verify capabilities against a pinned revision. |
| Tiberian Sun / Firestorm | [OpenTS](https://github.com/OpenTS-Developers/OpenTS) and [Vinifera](https://github.com/mstroehle/Vinifera) | Standalone reconstruction and bottom-up implementation references. Vinifera describes reliance on the original binary for unfinished functions. |
| Red Alert 2 / Yuri’s Revenge | [RA2 Engine](https://github.com/jlc-christie/ra2-engine), [Glasnost](https://github.com/egeozcan/glasnost), and [Vera20k](https://github.com/YuriPlanet/vera20k) | Rust candidates. Compare archive and map readers, simulation behavior and test coverage; verify campaign and asset requirements independently. |
| Red Alert 2 / Yuri’s Revenge | [ChronoStorm](https://github.com/cookgreen/ChronoStorm) and [Chrono Divide Mod SDK](https://github.com/chronodivide/mod-sdk) | Python engine candidate and browser mod interoperability reference, respectively. The SDK link is not a release of the Chrono Divide engine. |
| Classic game and mod client | [CnCNet client](https://github.com/CnCNet/xna-cncnet-client) | Useful launcher, lobby and mod interoperability reference. Not an engine or campaign donor. |

## Reuse and qualification

- Start with Vanilla Conquer and OpenRA for the classic formats and mission flows, EA source for authoritative behavior, and OpenSAGE/Thyme for the 3D pipeline. Prefer audited Rust modules where they meet the same workload. Compare existing code as a candidate for direct reuse, an isolated compatibility component, or a reference; choose per component, not per project title.
- Before importing code: pin its revision; verify the license and compatibility with CrownFold’s licensing decision; list dependencies, notices and any original-binary requirements. Public or decompiled code is not necessarily reusable. Keep third-party art, maps, audio, cinematics, names/branding and other assets out of the repository unless their redistribution is explicitly authorized. Where appropriate, qualify a documented import from files players lawfully have.
- Define full campaign support as playable from first mission through its ending with working objectives, cutscene handling where authorized, briefing, saves, mission branching and failure/retry. Track results by title and mission. Successful skirmish or map loading is not campaign completion.
- Use [Defilade](https://defiladerts.com/) as a behavior benchmark for squad autonomy, cover reactions and readable tactical decisions. It is a reference for original CrownFold gameplay, not a code or asset donor.

**Status:** documentation only. No sources have been vendored, no commercial content is bundled, and campaign implementation has not begun.

## Classic ↔ Enhanced: switch during play

Both modes run natively on CrownFold’s upgraded Rust engine. Classic is not a separate install or the original executable: it is a faithful compatibility profile on the same engine. Players can switch from Classic to Enhanced and back at any time, including during a campaign mission. Keep the current mission, objective state and player progress; returning to Classic must not silently retain Enhanced-only behavior.

- **Classic:** reproduce each original campaign's presentation, sounds, controls, faction rules, simulation timing, AI behavior and mission outcomes as closely as verifiable. Check against the original releases with licensed or player-provided content where required.
- **CrownFold Enhanced:** keep the full original campaign playable on the same engine, and add optional agent-assisted command, more autonomous squads, and Defilade-inspired reactions to danger, cover and rescue opportunities. Keep new orders legible and overridable. The expanded commander roster also belongs in CrownFold’s own modes.
- **Runtime switch:** make presentation changes immediate, and reconcile rules and AI at the next safe simulation tick without requiring the player to leave the mission. Preserve a reversible checkpoint and define explicit mappings for mode-specific entities and orders; no lost units, progress or save corruption. Maintain independent campaign slots, and test Classic → Enhanced → Classic against the same mission state.

Classic and Enhanced are design targets, not implemented features.

## Required classic lineup and expansions

The coverage below is committed roadmap scope, not a list of optional stretch goals. Sequence implementation by readiness: begin with the existing first campaign targets, then add the remaining entries. A later delivery wave does not remove a title from scope. This table names the full lineup explicitly so “full campaigns” includes the expansions rather than only the base games.

| Family | Required campaign and mission coverage |
| --- | --- |
| Tiberium | **Command & Conquer: Tiberian Dawn** and **The Covert Operations**; **Tiberian Sun** and **Firestorm**; **Command & Conquer 3: Tiberium Wars** and **Kane’s Wrath**; **Command & Conquer 4: Tiberian Twilight**. |
| Red Alert | **Red Alert**, **Counterstrike**, and **The Aftermath**; **Red Alert 2** and **Yuri’s Revenge**; **Red Alert 3** and **Uprising**. |
| Generals | **Command & Conquer: Generals** and **Zero Hour**, including the separately qualified Generals Challenge. |
| Renegade | **Command & Conquer: Renegade** is required as its original style of campaign. Reuse suitable CrownFold third-person systems; do not silently turn it into an RTS or count an RTS skirmish as coverage. |
| Dune | **Dune 2000** is a required separate classic track. Evaluate [OpenRA’s Dune 2000 support](https://www.openra.net/about/) and its [engine source](https://github.com/OpenRA/OpenRA) before building a new importer or rules implementation. Dune is a separate rights and content inventory, not part of the EA C&C collection. |

Use [EA’s Ultimate Collection lineup](https://news.ea.com/press-releases/press-releases-details/2012/EA-Gives-Strategy-Fans-the-Ultimate-Gift-with-the-17-Game-Compilation-Command--Conquer-The-Ultimate-Collection/default.aspx) as the base PC C&C and expansion inventory. Track each campaign, bonus mission, expansion mode and edition explicitly. Record original mission and AI verification separately from the Defilade-inspired Enhanced mode. During development, use authorized local installations to build and test imports; public builds default to player-provided original data where redistribution rights are not established.

### Westwood Dune RTS track

The Dune track covers all three Westwood-lineage RTS titles, each as required scope: **Dune II: The Building of a Dynasty** (also known as **Battle for Arrakis**), **Dune 2000**, and **Emperor: Battle for Dune**. Preserve each title’s campaigns, factions, original rules and Classic AI. Dune 2000 is the first integration candidate, not a substitute for the other two. The separate Cryo Dune game is not part of the Westwood RTS track.

- **Dune II:** evaluate [OpenDUNE](https://github.com/OpenDUNE/OpenDUNE) for recreation and format reference, and [Dune Dynasty](https://github.com/gameflorist/dunedynasty) for modernized behavior and preservation work.
- **Dune 2000:** evaluate [OpenRA](https://github.com/OpenRA/OpenRA) first; validate campaign and asset compatibility instead of assuming it.
- **Emperor: Battle for Dune:** evaluate [CorrinoEngine](https://github.com/cookgreen/CorrinoEngine) as an early compatibility candidate; do not assume complete campaigns, 3D feature parity, or redistribution rights.

## Required Star Wars track: Empire at War

Include **Star Wars: Empire at War** and **Forces of Corruption** as required, playable titles in CrownFold. Qualify the full original story campaigns, Galactic Conquest, and both ground and space battles separately. Preserve the original intros, mission briefings, cinematics and endings in Classic across **all** supported games and editions, using licensed or player-provided original media. Don't mark a campaign complete from a working importer or skirmish. Start with the [Gold Pack publisher listing](https://store.steampowered.com/app/32470/) and [Petroglyph's mod support documentation](https://www.petroglyphgames.com/eawmodtool/).

| Candidate | What to evaluate first | Limits to carry forward |
| --- | --- | --- |
| [Glenn332’s Empire at War: Browser Edition](https://github.com/Glenn332/Empire-At-War-Browser-Edition) | Lead reference for original-data import: MEG, XML, Lua, maps, models, animation/audio; ground and space skirmish, Workshop mod loading and large-battle profiling. | GPL-3.0 project code; mostly JavaScript/three.js with some Wasm, not a drop-in Rust engine. Its Galactic Conquest support is still in progress. Compare fixtures and architecture first; don't copy code before reviewing license compatibility. |
| [EAW:Remake (Rust/Bevy)](https://github.com/msch128/eaw-remake) | First Rust code-reuse candidate for 3D space battles, hardpoints, archive and data formats, and Galactic Conquest. | MIT project code. It targets Remake 4.0 data and expressly excludes ground battles, story campaigns and movies. Separate reusable crates from mod-specific assumptions and assets. |
| [OpenEAW](https://github.com/OpenEAW/OpenEAW) and [Empire at War Revised](https://github.com/EaW-Revised/EaW-Revised) | Independent engines for checking format assumptions and evaluating self-contained parsers; Revised is a C++/Godot Forces of Corruption preview. | Do not infer feature or campaign parity from a repository description. Pin working revisions and test imports before adopting code. |
| [EaWX Galactic Framework](https://github.com/SvenMarcus/eawx-galactic-framework), [Alamo Engine Tools](https://github.com/AlamoEngine-Tools), and [ModCheck](https://github.com/AlamoEngine-Tools/ModCheck) | Mission and Galactic Conquest scripting, format validation, broken references and mod regression fixtures. | Audit licenses by component; tooling is not a replacement game engine. |
| [Thrawn’s Revenge](https://thrawnsrevenge.com/) and [Empire at War: Remake 4.0](https://steamcommunity.com/sharedfiles/filedetails/?id=1770851727) | Compare mod compatibility, alternate campaigns, fleet scale and balance as explicit benchmarks. | Mods are separately authored; keep original campaign validation distinct, and don't bundle their assets. |

## Direct unit control in every game and edition

Make **first-person, third-person, and RTS command views** core engine capabilities in both Classic and Enhanced, not an expansion, mod, scripted set piece, or camera-only gimmick. At any point during active play, a player can take direct control of any unit they can command and hand it back immediately, across every supported title and edition. This includes infantry and heroes, ground vehicles, aircraft, fighters and capital ships where present; crewed, stationary, utility or squad entities use controls appropriate to their capabilities. Each view must offer real movement, aiming, interactions and available unit abilities as applicable, not invent abilities the unit never had. The original Classic rules, AI, HUD and controls remain the default when the player stays in RTS view.

- Use the same authoritative unit and simulation across all views. View changes must not reset position, health, cooldowns, objective state, other units' orders, or mission progress. Define how current and queued orders are handed between player and AI on enter/exit, and handle destroyed units, objectives, cinematic transitions, saves and replays explicitly.
- Verify actual playable controls, fast switching and clean handoff in real missions for every applicable unit class, title and edition, in both Classic and Enhanced. Include transitions back to strategic command after ground and space combat, with no duplicate inputs or divergent mission state. Qualify campaign, skirmish and multiplayer separately rather than using one passing mode as proof of the others.
