import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runCrossDomainCycle, inspectCrossDomainCycle } from '../src/cross-domain-cycle.mjs';

test('cycle fails before executing or creating an output when not authorized',async()=>{
 await assert.rejects(runCrossDomainCycle({cinemaRepo:'/not-a-checkout',outputDir:'/not-an-output'}),/Explicit local execution approval/);
});
test('cycle rejects missing trusted paths and refuses source checkout outputs',async()=>{
 await assert.rejects(runCrossDomainCycle({authorized:true}),/Trusted checkout and new output path/);
 await assert.rejects(runCrossDomainCycle({cinemaRepo:'/tmp/cinema',outputDir:'/tmp/cinema/run',authorized:true}),/outside the source checkouts/);
});
test('inspect fails closed on an incomplete or unknown seal',async()=>{
 const path=await mkdtemp(join(tmpdir(),'nexus-cycle-'));
 try{
  await assert.rejects(inspectCrossDomainCycle(path),/ENOENT/);
  await writeFile(join(path,'seal.json'),JSON.stringify({schema:'nexus.cross-domain-seal.v1',artifacts:{}}));
  await assert.rejects(inspectCrossDomainCycle(path),/Incomplete or unknown seal/);
 }finally{await rm(path,{recursive:true,force:true});}
});
