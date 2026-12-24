// Read-only source-derived exchange manifest for CrownFold issue #37.
// No deck/hand engine, game runtime, asset or consumer-acceptance claim.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,lstatSync,realpathSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const HEX40=/^[0-9a-f]{40}$/;
const ID=/^[a-z0-9]+(?:[._:-][a-z0-9]+)*$/;
const SCHEMA='https://github.com/Herbertofury/Athena/blob/8067487a3f83d1a6a89a4cbd518fa62bd78ce387/guidance/schemas/game-system-package.schema.json';
const CONTRACT='crownfold.lineage.v1';
const rows=catalog=>Object.entries(catalog).map(([id,row])=>({...row,id}));

export function buildLineageExchange({commit,sourceBlob,version,license},lineage){
 const {COMMANDER_HERITAGES,LOST_TECH,WEAVE_SYNERGIES,WAR_POWERS,MAX_WEAVE_SLOTS,makeLineage,migrateLineage}=lineage;
 if(typeof commit!=='string'||typeof sourceBlob!=='string'||!HEX40.test(commit)||!HEX40.test(sourceBlob))throw new Error('Exact Git commit and lineage blob IDs are required');
 if(typeof version!=='string'||!/^\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.-]+)?$/.test(version)||typeof license!=='string'||!license.trim())throw new Error('Package version and declared code license are required');
 const technologies=rows(LOST_TECH),weaves=WEAVE_SYNERGIES.map(row=>({...row})),heritages=rows(COMMANDER_HERITAGES),powers=rows(WAR_POWERS);
 const techIds=new Set(technologies.map(row=>row.id)),weaveIds=new Set(),pairs=new Set();
 if(technologies.some(row=>!ID.test(row.id))||techIds.size!==technologies.length)throw new Error('Invalid technology identity');
 for(const row of technologies){
  if(!Number.isInteger(row.cost)||row.cost<0||!Object.hasOwn(COMMANDER_HERITAGES,row.era))throw new Error('Invalid technology metadata: '+row.id);
 }
 for(const weave of weaves){
  const pair=[weave.a,weave.b].sort().join(':');
  if(!ID.test(weave.id)||weaveIds.has(weave.id)||!techIds.has(weave.a)||!techIds.has(weave.b)||weave.a===weave.b||pairs.has(pair))throw new Error('Invalid or duplicate weave edge: '+weave.id);
  weaveIds.add(weave.id);pairs.add(pair);
 }
 for(const power of powers)if(!techIds.has(power.unlock))throw new Error('Missing power unlock: '+power.id);
 const fixtureInputs=[
  {id:'legacy-default',input:null},
  {id:'duplicates-unknown-over-cap',input:{commanderEra:'steam',researched:['murmuration','clock_oracle','bone_lattice','unknown','murmuration'],equipped:['murmuration','unknown','clock_oracle','bone_lattice','ghost_protocol','murmuration']}},
  {id:'explicit-empty-loadout',input:{commanderEra:'neon',researched:['phase_archive'],equipped:[]}}
 ];
 const migrationFixtures=fixtureInputs.map(({id,input})=>({id,input,output:migrateLineage(input)}));
 return {
  schemaVersion:1,id:'crownfold.lineage-exchange',version,kind:'shared-gameplay',
  owner:{repository:'Herbertofury/CrownFold',commit,path:'src/lineage.mjs'},
  license:{code:license,content:'Owner-review required; no redistribution permission inferred',assets:'Not included'},
  contractVersion:CONTRACT,capabilities:['gameplay.build-synergies','gameplay.save-progression'],
  hostRequirements:[{runtime:'JavaScript ES modules',version:'Node.js 22+ for exporter/test; host adapter required',notes:'CrownFold frontier state owns research, insight and equipped technology. No deck, hand, turn or card-play engine is exported.'}],
  dependencies:[],permissions:[],dataOwnership:'host-owned',
  migrations:[{from:'legacy lineage shape',to:CONTRACT,commandOrEntry:'migrateLineage(data)',reversible:false,notes:'Unknown identities discarded; starter research restored; ordered equipped slots capped.'}],
  testEvidence:[{id:'lineage-exchange-fixtures',command:'node --test tests/lineage_exchange.test.mjs',evidenceLevel:'fixture',notes:'Source projection and actual migration/active-weave function regression only; no native browser or consumer acceptance.'}],
  consumers:[],
  extensions:{crownfold:{schema:SCHEMA,sourceBlob,maxWeaveSlots:MAX_WEAVE_SLOTS,defaultState:makeLineage(),technologies,weaves,heritages,powers,migrationFixtures,scope:'Research and equipped passive synergies only; no universal game engine or deckbuilder, no asset package, no publication.'}}
 };
}

// Repository identity is derived from this script, never an ambient GIT_DIR,
// alternate index/object store or caller-selected worktree. This is a normal
// source-checkout integrity check, not a hostile filesystem/TOCTOU sandbox.
const GIT_ENV=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.toUpperCase().startsWith('GIT_')));
Object.assign(GIT_ENV,{GIT_TERMINAL_PROMPT:'0',GIT_OPTIONAL_LOCKS:'0',GIT_NO_REPLACE_OBJECTS:'1'});
function git(root,args){return execFileSync('git',args,{cwd:root,env:GIT_ENV,stdio:['ignore','pipe','pipe']});}
function gitText(root,args){return git(root,args).toString('utf8').trim();}
function gitBlobHash(bytes){return createHash('sha1').update(Buffer.from(`blob ${bytes.length}\0`)).update(bytes).digest('hex');}

// Accept actual blob bytes, or only their uniform LF->CRLF checkout form.
// Do not use index flags, diff status, executable clean filters or arbitrary
// text normalization as proof of the checked-out bytes.
export function matchesTrackedText(working,tracked){
 if(!Buffer.isBuffer(working)||!Buffer.isBuffer(tracked))return false;
 if(working.equals(tracked))return true;
 if(tracked.includes(13)||tracked.includes(0))return false;
 const text=tracked.toString('utf8');
 if(!Buffer.from(text,'utf8').equals(tracked))return false;
 return working.equals(Buffer.from(text.replaceAll('\n','\r\n'),'utf8'));
}
function verifiedBlob(root,commit,relative){
 const blob=gitText(root,['rev-parse',`${commit}:${relative}`]);
 if(!HEX40.test(blob))throw new Error('Invalid tracked blob identity: '+relative);
 const tracked=git(root,['cat-file','blob',blob]);
 if(gitBlobHash(tracked)!==blob)throw new Error('Tracked Git blob hash mismatch: '+relative);
 const file=path.join(root,relative);
 if(!lstatSync(file).isFile()||!matchesTrackedText(readFileSync(file),tracked))throw new Error('Working file differs from tracked blob: '+relative);
 return {blob,tracked};
}
export async function readVerifiedLineageExchange(){
 const root=realpathSync(fileURLToPath(new URL('..',import.meta.url)));
 const top=realpathSync(gitText(root,['rev-parse','--show-toplevel']));
 if(top!==root)throw new Error('Git top-level does not match exporter checkout');
 const commit=gitText(root,['rev-parse','HEAD']);
 if(!HEX40.test(commit))throw new Error('Invalid Git commit identity');
 const source=verifiedBlob(root,commit,'src/lineage.mjs');
 const metadata=verifiedBlob(root,commit,'package.json');
 verifiedBlob(root,commit,'scripts/export-lineage-contract.mjs');
 // Import only after normal checkout identity verification. This does not
 // protect against a concurrent write between the check and the import.
 const lineage=await import('../src/lineage.mjs');
 const {version,license}=JSON.parse(metadata.tracked.toString('utf8'));
 return buildLineageExchange({commit,sourceBlob:source.blob,version,license},lineage);
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{process.stdout.write(JSON.stringify(await readVerifiedLineageExchange(),null,2)+'\n');}
 catch(error){console.error('Lineage exchange refused: '+error.message);process.exitCode=1;}
}
