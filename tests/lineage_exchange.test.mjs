import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildLineageExchange,readVerifiedLineageExchange,matchesTrackedText} from '../scripts/export-lineage-contract.mjs';
import * as lineage from '../src/lineage.mjs';
const {LOST_TECH,WEAVE_SYNERGIES,COMMANDER_HERITAGES,WAR_POWERS,MAX_WEAVE_SLOTS,makeLineage,migrateLineage,activeWeaves}=lineage;
const exchange=identity=>buildLineageExchange(identity,lineage);

const identity={commit:'1'.repeat(40),sourceBlob:'2'.repeat(40),version:'0.8.0',license:'UNLICENSED'};
const project=rows=>Object.fromEntries(rows.map(({id,...row})=>[id,row]));

test('source lineage exchange preserves exact host definitions and graph, not a deckbuilder',()=>{
 const manifest=exchange(identity),data=manifest.extensions.crownfold;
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
 const {migrationFixtures}=exchange(identity).extensions.crownfold;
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
 const a=exchange(identity),b=exchange(identity);
 a.extensions.crownfold.technologies[0].name='changed consumer';
 a.extensions.crownfold.weaves[0].a='unregistered';
 a.extensions.crownfold.defaultState.equipped.length=0;
 assert.deepEqual(exchange(identity),b);
 assert.equal(LOST_TECH.oath_geometry.name,'OATH GEOMETRY');
 assert.equal(WEAVE_SYNERGIES[0].a,'oath_geometry');
 for(const bad of [{commit:['1'.repeat(40)]},{sourceBlob:'nope'},{license:''},{version:'unknown'}]){
  assert.throws(()=>exchange({...identity,...bad}));
 }
});

test('actual clean checkout CLI binds manifest to checked-out Git identities',async t=>{
 const cwd=fileURLToPath(new URL('..',import.meta.url));
 const git=args=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
 try{if(git(['rev-parse','--is-inside-work-tree'])!=='true'){t.skip('Source archive has no Git identity');return;}}
 catch{t.skip('Source archive has no Git identity');return;}
 const direct=await readVerifiedLineageExchange();
 const output=JSON.parse(execFileSync(process.execPath,['scripts/export-lineage-contract.mjs'],{cwd,encoding:'utf8'}));
 assert.deepEqual(output,direct);
 assert.equal(output.owner.commit,git(['rev-parse','HEAD']));
 assert.equal(output.extensions.crownfold.sourceBlob,git(['rev-parse','HEAD:src/lineage.mjs']));
});

test('tracked text comparison accepts only exact bytes or uniform CRLF checkout conversion',()=>{
 const tracked=Buffer.from('one\ntwo\n');
 assert.equal(matchesTrackedText(tracked,tracked),true);
 assert.equal(matchesTrackedText(Buffer.from('one\r\ntwo\r\n'),tracked),true);
 assert.equal(matchesTrackedText(Buffer.from('one\r\ntwo\n'),tracked),false);
 assert.equal(matchesTrackedText(Buffer.from('one\ntwo changed\n'),tracked),false);
 assert.equal(matchesTrackedText(Buffer.from([0xff,13,10]),Buffer.from([0xff,10])),false);
});

test('disposable Git checkout rejects hidden-index mutations and ignores ambient repository redirects',()=>{
 const sourceRoot=fileURLToPath(new URL('..',import.meta.url));
 const tmp=mkdtempSync(path.join(tmpdir(),'crownfold-lineage-identity-'));
 const root=path.join(tmp,'actual'),other=path.join(tmp,'ambient');
 const files=['scripts/export-lineage-contract.mjs','src/lineage.mjs','package.json'];
 const cleanEnv=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.toUpperCase().startsWith('GIT_')));
 const git=(cwd,args)=>execFileSync('git',args,{cwd,encoding:'utf8',env:cleanEnv}).trim();
 const makeRepo=folder=>{
  mkdirSync(path.join(folder,'scripts'),{recursive:true});mkdirSync(path.join(folder,'src'),{recursive:true});
  for(const file of files)writeFileSync(path.join(folder,file),Buffer.from(readFileSync(path.join(sourceRoot,file),'utf8').replace(/\r\n/g,'\n')));
  git(folder,['init','-q']);git(folder,['config','user.name','Synthetic Fixture']);git(folder,['config','user.email','fixture@example.invalid']);
  git(folder,['config','core.autocrlf','false']);git(folder,['config','commit.gpgsign','false']);
  git(folder,['add',...files]);git(folder,['commit','-qm','Synthetic source fixture']);
 };
 const cli=(cwd,env=cleanEnv)=>spawnSync(process.execPath,[path.join(root,files[0])],{cwd,env,encoding:'utf8'});
 try{
  makeRepo(root);makeRepo(other); // Ensure different commit/tree identity in ambient repository.
  writeFileSync(path.join(other,'package.json'),Buffer.from(JSON.stringify({version:'9.9.9',license:'UNLICENSED'})));
  git(other,['add','package.json']);git(other,['commit','-qm','Different synthetic package metadata']);
  const clean=cli(root);assert.equal(clean.status,0,clean.stderr);
  const manifest=JSON.parse(clean.stdout);assert.equal(manifest.owner.commit,git(root,['rev-parse','HEAD']));
  const ambient={...cleanEnv,GIT_DIR:path.join(other,'.git'),GIT_WORK_TREE:other,GIT_INDEX_FILE:path.join(other,'.git','index'),GIT_OBJECT_DIRECTORY:path.join(other,'.git','objects')};
  const redirected=cli(other,ambient);assert.equal(redirected.status,0,redirected.stderr);
  assert.deepEqual(JSON.parse(redirected.stdout),manifest);

  for(const [flag,file,mutate] of [
   ['assume-unchanged','src/lineage.mjs',bytes=>Buffer.concat([bytes,Buffer.from('\n// hidden synthetic edit\n')])],
   ['skip-worktree','package.json',bytes=>Buffer.from(JSON.stringify({...JSON.parse(bytes.toString()),version:'9.9.9'}))],
   ['assume-unchanged',files[0],bytes=>Buffer.concat([bytes,Buffer.from('\n// hidden synthetic exporter edit\n')])]
  ]){
   const full=path.join(root,file),original=readFileSync(full);
   git(root,['update-index','--'+flag,file]);writeFileSync(full,mutate(original));
   assert.equal(git(root,['diff','--name-only','HEAD','--',file]),''); // Original guard missed this.
   const refused=cli(root);assert.notEqual(refused.status,0);assert.equal(refused.stdout,'');
   assert.match(refused.stderr,/Working file differs from tracked blob/);
   writeFileSync(full,original);git(root,['update-index','--no-'+flag,file]);
  }
  const nested=path.join(root,'nested');
  mkdirSync(path.join(nested,'scripts'),{recursive:true});mkdirSync(path.join(nested,'src'),{recursive:true});
  for(const file of files)writeFileSync(path.join(nested,file),readFileSync(path.join(root,file)));
  const wrongRoot=spawnSync(process.execPath,[path.join(nested,files[0])],{cwd:root,env:ambient,encoding:'utf8'});
  assert.notEqual(wrongRoot.status,0);assert.equal(wrongRoot.stdout,'');assert.match(wrongRoot.stderr,/Git top-level does not match exporter checkout/);
  for(const file of files){
   const full=path.join(root,file),bytes=readFileSync(full);
   writeFileSync(full,Buffer.from(bytes.toString('utf8').replace(/\r?\n/g,'\r\n')));
  }
  const crlf=cli(root);assert.equal(crlf.status,0,crlf.stderr);
  assert.deepEqual(JSON.parse(crlf.stdout),manifest);
 }finally{rmSync(tmp,{recursive:true,force:true});}
});
