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
