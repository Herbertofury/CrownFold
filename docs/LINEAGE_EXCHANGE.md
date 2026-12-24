# CrownFold lineage exchange

This is a source-derived, read-only candidate for [CrownFold #37](https://github.com/Herbertofury/CrownFold/issues/37) and the [Athena Game Systems Exchange](https://github.com/Herbertofury/Athena/issues/364). It exposes the existing research/equipment and synergy graph, **not** a card-play, deckbuilding, turn or roguelike engine.

From a clean tracked Git checkout with Node.js 22+:

```sh
node scripts/export-lineage-contract.mjs
node --test tests/lineage_exchange.test.mjs
```

The exporter writes JSON to stdout, neither installs nor modifies anything, and binds Git's top-level directory to the exporter checkout, ignores ambient Git repository-local environment values, and compares the lineage source, package metadata and exporter working bytes with the hashed tracked Git blobs (allowing only uniform LF-to-CRLF checkout conversion). Hidden index flags are not accepted as proof. This is a normal checkout integrity check, not a hostile-filesystem or concurrent-mutation sandbox. The manifest records the exact commit, source Git blob, package version and code license. The format follows Athena's existing [game-system package schema at revision 8067487a3f83d1a6a89a4cbd518fa62bd78ce387](https://github.com/Herbertofury/Athena/blob/8067487a3f83d1a6a89a4cbd518fa62bd78ce387/guidance/schemas/game-system-package.schema.json); CrownFold-only source fields live in `extensions.crownfold`, not a competing common registry. No assets, executable engine copy, save files or external access are included. CrownFold is UNLICENSED; reuse beyond the owner's projects requires explicit rights review.

The projection includes the exact current technology and heritage definitions, stable synergy edges, war-power unlock references, the equipped-slot bound, and actual default/migrated lineage fixtures. The tests compare against `src/lineage.mjs` rather than duplicating the catalogue; they exercise actual active-weave and migration functions, reject invalid source identifiers and verify the clean checkout CLI's source identity, including a disposable synthetic checkout with hidden index flags, ambient repository redirects and normal newline conversion. Research/insight, equipped state, campaign and economy remain host-owned, unchanged. Effect text is the current host description, not a new executable effect DSL.

**Evidence boundary:** source projection and synthetic fixture verification only. The current checkout's ordinary browser/gameplay suites still determine runtime acceptance. No second host has adopted this package, recipient or registry entry is not automatically accepted, and no release claim is made. Athena's canonical capability records should only be updated after this exact source/test candidate is reviewed.
