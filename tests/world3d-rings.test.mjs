import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld3DState,createAgentProfileState} from '../app/world3d-runtime.mjs';
import {initializeNexusEconomy,getAgentWallet,purchaseNexusRing,NEXUS_RING_OFFERS} from '../app/world3d-rings.mjs';

const now='2026-12-20T20:00:00.000Z';
function world(){
  return initializeNexusEconomy(createWorld3DState({agent:createAgentProfileState()}),{now});
}

test('world genesis creates an explicit starter allocation with an auditable ledger entry',()=>{
  const state=world();
  assert.equal(getAgentWallet(state).balance,25);
  assert.equal(state.economy.ledger[0].type,'GENESIS_ALLOCATION');
  assert.equal(state.agent.ring,null);
});

test('an agent can acquire and bind a Nexus Ring from the Market',()=>{
  const state=world(),offer=NEXUS_RING_OFFERS[0];
  const result=purchaseNexusRing(state,offer.id,state.agent.agentId,now);
  assert.equal(result.ok,true);
  assert.equal(result.ring.ownerAgentId,state.agent.agentId);
  assert.equal(result.ring.status,'BOUND');
  assert.deepEqual(result.ring.permissions,[]);
  assert.equal(getAgentWallet(result.state).balance,5);
  assert.equal(result.state.economy.ledger.at(-1).type,'MARKET_PURCHASE');
  assert.equal(result.state.agent.events.at(-1).type,'NEXUS_RING_BOUND');
});

test('a bound ring cannot be purchased twice for the same agent',()=>{
  const first=purchaseNexusRing(world(),NEXUS_RING_OFFERS[0].id,undefined,now);
  const second=purchaseNexusRing(first.state,NEXUS_RING_OFFERS[0].id,undefined,now);
  assert.equal(second.ok,false);
  assert.equal(second.reason,'already-bound');
  assert.equal(getAgentWallet(second.state).balance,5);
});

test('insufficient funds and unknown agents/offers do not mutate the world',()=>{
  let state=world();
  state={...state,economy:{...state.economy,wallets:{[state.agent.agentId]:{balance:0}}}};
  const poor=purchaseNexusRing(state,NEXUS_RING_OFFERS[0].id,undefined,now);
  assert.equal(poor.ok,false);
  assert.equal(poor.reason,'insufficient-funds');
  assert.equal(poor.state.agent.ring,null);
  assert.throws(()=>purchaseNexusRing(world(),'unknown-ring',undefined,now),/not found/);
  assert.throws(()=>purchaseNexusRing(world(),NEXUS_RING_OFFERS[0].id,'other-agent',now),/registered agent/);
});

test('ring ownership does not grant domain or tool permissions',()=>{
  const result=purchaseNexusRing(world(),NEXUS_RING_OFFERS[0].id,undefined,now);
  assert.deepEqual(result.ring.permissions,[]);
  assert.equal(result.state.agent.permissions.length,0);
});
