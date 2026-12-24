import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {buildLineageExchange,readVerifiedLineageExchange} from '../scripts/export-lineage-contract.mjs';
import {LOST_TECH,WEAVE_SYNERGIES,COMMANDER_HERITAGES,WAR_POWERS,MAX_WEAVE_SLOTS,makeLineage,migrateLineage,activeWeaves} from '../src/lineage.mjs';

const identity={commit:'1'.repeat(40),sourceBlob:'2'.repeat(40),version:'0.8.0',license:'UNLICENSED'};
const project=rows=>Object.fromEntries(rows.map(({id,...row})=>[id,row]));

test('source lineage exchange preserves exact host definitions and graph, not a deckbuilder',()=>{
 const manifest=buildLineageExchange(identity),data=manifest.extensions.crownfold;
 assert.equal(manifest.kind,'shared-gameplay');
 assert.deepEqual(manifest.owner,{repository:'Herbertofury/CrownFold',commit:identity.commit,path:'src/lineage.mjs'});
 assert.equal(data.sourceBlob,identity.sourceBlob);
 assert.equal(manifest.license.code,'UNLICENSED');
 assert.equal(manifest.dataOwnership,'host-owned');
 assert.deepEqual(manifest.capabilities,['gameplay.build-synergies','gameplay.save-progression']);
 assert.deepEqual(manifest.consumers,[]);
 assert.equal(manifest.testEvidence[0].evidenceLevel,'fixture');
 assert.deepEqual(project(data.technologies),LOST_TECH);
 assert.deepEqual(project(data.heritages),COMMANDER_HERITAGES);
 assert.deepEqual(project(data.powers),WAR_POWERS);
 assert.deepEqual(data.weaves,WEAVE_SYNERGIES);
 assert.equal(data.maxWeaveSlots,MAX_WEAVE_SLOTS);
 assert.deepEqual(data.defaultState,makeLineage());
 for(const weave of data.weaves){
  const state={temporal:{lineage:{...makeLineage(),equipped:[weave.a,weave.b]}}};
  assert.deepEqual(activeWeaves(state).map(x=>x.id),[weave.id]);
  state.temporal.lineage.equipped=[weave.a];
  assert.deepEqual(activeWeaves(state),[]);
 }
});

test('actual save migration fixtures retain starter research, ordering, slot bound and empty loadouts',()=>{
 const {migrationFixtures}=buildLineageExchange(identity).extensions.crownfold;
 assert.deepEqual(migrationFixtures.map(x=>x.id),['legacy-default','duplicates-unknown-over-cap','explicit-empty-loadout']);
 assert.deepEqual(migrationFixtures[0].output,makeLineage());
 assert.deepEqual(migrationFixtures[1].output,{commanderEra:'steam',researched:['oath_geometry','ghost_protocol','murmuration','clock_oracle','bone_lattice'],equipped:['murmuration','clock_oracle','bone_lattice']});
 assert.deepEqual(migrationFixtures[2].output,{commanderEra:'neon',researched:['oath_geometry','ghost_protocol','phase_archive'],equipped:[]});
 for(const fixture of migrationFixtures){
  assert.deepEqual(fixture.output,migrateLineage(fixture.input));
  assert.deepEqual(migrateLineage(fixture.output),fixture.output);
 }
});

test('exchange output is isolated from immutable runtime catalog identities and rejects coerced source identities',()=>{
 const a=buildLineageExchange(identity),b=buildLineageExchange(identity);
 a.extensions.crownfold.technologies[0].name='changed consumer';
 a.extensions.crownfold.weaves[0].a='unregistered';
 a.extensions.crownfold.defaultState.equipped.length=0;
 assert.deepEqual(buildLineageExchange(identity),b);
 assert.equal(LOST_TECH.oath_geometry.name,'OATH GEOMETRY');
 assert.equal(WEAVE_SYNERGIES[0].a,'oath_geometry');
 for(const bad of [{commit:['1'.repeat(40)]},{sourceBlob:'nope'},{license:''},{version:'unknown'}]){
  assert.throws(()=>buildLineageExchange({...identity,...bad}));
 }
});

test('actual clean checkout CLI binds manifest to checked-out Git identities',t=>{
 const cwd=fileURLToPath(new URL('..',import.meta.url));
 const git=args=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
 try{if(git(['rev-parse','--is-inside-work-tree'])!=='true'){t.skip('Source archive has no Git identity');return;}}
 catch{t.skip('Source archive has no Git identity');return;}
 const direct=readVerifiedLineageExchange();
 const output=JSON.parse(execFileSync(process.execPath,['scripts/export-lineage-contract.mjs'],{cwd,encoding:'utf8'}));
 assert.deepEqual(output,direct);
 assert.equal(output.owner.commit,git(['rev-parse','HEAD']));
 assert.equal(output.extensions.crownfold.sourceBlob,git(['rev-parse','HEAD:src/lineage.mjs']));
});
