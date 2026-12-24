// Read-only source-derived exchange manifest for CrownFold issue #37.
// No deck/hand engine, game runtime, asset or consumer-acceptance claim.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {COMMANDER_HERITAGES,LOST_TECH,WEAVE_SYNERGIES,WAR_POWERS,MAX_WEAVE_SLOTS,makeLineage,migrateLineage} from '../src/lineage.mjs';

const HEX40=/^[0-9a-f]{40}$/;
const ID=/^[a-z0-9]+(?:[._:-][a-z0-9]+)*$/;
const SCHEMA='https://github.com/Herbertofury/Athena/blob/8067487a3f83d1a6a89a4cbd518fa62bd78ce387/guidance/schemas/game-system-package.schema.json';
const CONTRACT='crownfold.lineage.v1';
const rows=catalog=>Object.entries(catalog).map(([id,row])=>({...row,id}));

export function buildLineageExchange({commit,sourceBlob,version,license}){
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

function git(args){return execFileSync('git',args,{cwd:fileURLToPath(new URL('..',import.meta.url)),encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();}
export function readVerifiedLineageExchange(){
 // Fail closed if the checked-out source, package metadata or exporter differs
 // from tracked HEAD. Git applies its ordinary text normalization on compare.
 const source='src/lineage.mjs',metadata='package.json',exporter='scripts/export-lineage-contract.mjs';
 git(['diff','--quiet','HEAD','--',source,metadata,exporter]);
 const commit=git(['rev-parse','HEAD']),sourceBlob=git(['rev-parse','HEAD:'+source]);
 git(['rev-parse','HEAD:'+metadata]);git(['rev-parse','HEAD:'+exporter]);
 const {version,license}=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
 return buildLineageExchange({commit,sourceBlob,version,license});
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{process.stdout.write(JSON.stringify(readVerifiedLineageExchange(),null,2)+'\n');}
 catch(error){console.error('Lineage exchange refused: '+error.message);process.exitCode=1;}
}
