import test from 'node:test';
import assert from 'node:assert/strict';
import {REGIONS,MARKET_OFFERS,createWorldState,shortestSemanticPath,appraiseContribution,submitContribution,verifyContribution,addDiscovery,purchaseMarketAsset} from '../app/world-runtime.mjs';

test('world genome exposes connected semantic regions',()=>{
 assert.equal(REGIONS.length,9);
 for(const region of REGIONS)for(const next of region.connections)assert.ok(REGIONS.some(item=>item.id===next));
 const route=shortestSemanticPath('gate','archive');
 assert.equal(route.path[0],'gate');assert.equal(route.path.at(-1),'archive');assert.ok(route.distance>0);
});
test('semantic route rejects unknown regions',()=>assert.throws(()=>shortestSemanticPath('gate','missing'),/Unknown semantic region/));
test('contribution appraisal weights novelty, utility and impact without minting rewards',()=>{
 const appraisal=appraiseContribution({novelty:100,utility:100,impact:100,reusability:0,provenance:0});
 assert.equal(appraisal.score,80);assert.equal(appraisal.estimatedTokens,160);assert.equal(appraisal.status,'UNMEASURED');
});
test('contribution remains pending until independent verification passes',()=>{
 const state=createWorldState({now:'2026-12-20T00:00:00.000Z'});
 const contribution=submitContribution(state,{title:'Semantic graph engine',description:'A reusable graph engine with tests and provenance.',novelty:90,utility:80,impact:70,reusability:90,provenance:90},'2026-12-20T00:01:00.000Z');
 assert.equal(contribution.status,'PENDING_REVIEW');assert.equal(state.player.tokens,25);assert.equal(contribution.awardedTokens,0);
 verifyContribution(state,contribution.id,{status:'PASS',reviewer:'veridex-test',now:'2026-12-20T00:02:00.000Z'});
 assert.ok(state.player.tokens>25);assert.ok(contribution.awardedHp>0);
 verifyContribution(state,contribution.id,{status:'PASS',reviewer:'veridex-test',now:'2026-12-20T00:03:00.000Z'});
 assert.equal(state.player.tokens,25+contribution.appraisal.estimatedTokens);
});
test('discoveries are persistent, unique and increase knowledge',()=>{
 const state=createWorldState(),fragment={id:'f1',name:'Origin Fragment',regionId:'gate',description:'A first trace.'};
 assert.equal(addDiscovery(state,fragment),true);assert.equal(addDiscovery(state,fragment),false);
 assert.equal(state.player.knowledge,10);assert.deepEqual(state.player.inventory,['f1']);
});

test('market purchases exchange tokens for persistent owned assets',()=>{
 const state=createWorldState({now:'2026-12-20T00:00:00.000Z'}),offer=MARKET_OFFERS[0];
 const result=purchaseMarketAsset(state,offer.id,'2026-12-20T00:01:00.000Z');
 assert.equal(result.ok,true);assert.equal(state.player.tokens,25-offer.cost);assert.ok(state.player.inventory.includes(offer.id));
 assert.equal(purchaseMarketAsset(state,offer.id).reason,'already-owned');
 assert.throws(()=>purchaseMarketAsset(state,'missing'),/Market asset not found/);
});
