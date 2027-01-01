import test from 'node:test';
import assert from 'node:assert/strict';
import {createCinemaSwarmLaunchUrl,createCinemaSwarmWorldSeed,regionById} from '../app/world3d-runtime.mjs';

test('CinemaSwarm launch URL transports the complete current Nexus seed',()=>{
  const seed=createCinemaSwarmWorldSeed(regionById('forge'),{revision:7});
  const url=createCinemaSwarmLaunchUrl(seed,'https://studio.example/studio/worlds');
  const parsed=new URL(url);
  assert.equal(parsed.pathname,'/studio/worlds');
  assert.deepEqual(JSON.parse(parsed.searchParams.get('nexusSeed')),seed);
});

test('CinemaSwarm launch URL rejects invalid seeds and destinations',()=>{
  assert.throws(()=>createCinemaSwarmLaunchUrl({},'https://studio.example'),/Valid Nexus world seed/);
  assert.throws(()=>createCinemaSwarmLaunchUrl({schema:'navel-gazer.cinema-swarm-world-seed.v1'},''),/URL required/);
});

test('CinemaSwarm handoff rejects dangerous or unrelated destination URLs',()=>{
 const seed=createCinemaSwarmWorldSeed(regionById('forge'));
 for(const url of ['javascript:alert(1)','http://studio.example/studio/worlds','https://username:password@studio.example/studio/worlds','https://studio.example/other'])assert.throws(()=>createCinemaSwarmLaunchUrl(seed,url),/trusted HTTPS/);
 assert.equal(new URL(createCinemaSwarmLaunchUrl(seed,'http://127.0.0.1:4321/studio/worlds')).hostname,'127.0.0.1');
});
