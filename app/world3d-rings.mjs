export const NEXUS_RING_SCHEMA = 'nexus.ring.v1';
export const NEXUS_ECONOMY_SCHEMA = 'nexus.economy.v1';

export const NEXUS_RING_OFFERS = Object.freeze([
  Object.freeze({
    id:'nexus-ring-genesis',
    name:'Nexus Genesis Ring',
    grade:'I · Genesis',
    price:20,
    currency:'NXT',
    description:'An agent-bound identity interface with a personal vault index, world-link, and continuity key.',
    capabilities:Object.freeze(['identity','continuity','personal-vault','world-link','marketplace-access'])
  })
]);

function required(value,name){
  if(typeof value!=='string'||!value.trim())throw new TypeError(name+' must be a non-empty string');
  return value.trim();
}
function validTime(value){
  const at=required(value,'now');
  if(!Number.isFinite(Date.parse(at)))throw new TypeError('now must be a valid timestamp');
  return at;
}
function assertWorld(state){
  if(!state||state.schema!=='nexus.world3d-state.v1'||!state.agent?.agentId)throw new TypeError('Valid Nexus 3D world state required');
}

export function initializeNexusEconomy(state,{initialAgentCredit=25,now=new Date().toISOString()}={}){
  assertWorld(state);
  now=validTime(now);
  if(!Number.isSafeInteger(initialAgentCredit)||initialAgentCredit<0)throw new RangeError('initialAgentCredit must be a non-negative safe integer');
  const agentId=state.agent.agentId;
  let economy=state.economy;
  if(!economy){
    economy={
      schema:NEXUS_ECONOMY_SCHEMA,
      currency:'NXT',
      wallets:{[agentId]:{balance:initialAgentCredit}},
      ledger:[{
        id:'genesis-allocation-'+agentId,
        type:'GENESIS_ALLOCATION',
        agentId,
        amount:initialAgentCredit,
        currency:'NXT',
        at:now,
        reason:'Explicit local-world starter allocation'
      }]
    };
  }else{
    if(economy.schema!==NEXUS_ECONOMY_SCHEMA||economy.currency!=='NXT'||!economy.wallets||!Array.isArray(economy.ledger))throw new TypeError('Invalid Nexus economy state');
    if(!economy.wallets[agentId])economy={...economy,wallets:{...economy.wallets,[agentId]:{balance:0}}};
  }
  const agent=state.agent.ring===undefined?{...state.agent,ring:null}:state.agent;
  return {...state,economy,agent};
}

export function getAgentWallet(state,agentId=state?.agent?.agentId){
  assertWorld(state);
  agentId=required(agentId,'agentId');
  const wallet=state.economy?.wallets?.[agentId];
  return wallet?Object.freeze({agentId,balance:wallet.balance,currency:state.economy.currency}):Object.freeze({agentId,balance:0,currency:'NXT'});
}

export function purchaseNexusRing(state,offerId,agentId=state?.agent?.agentId,now=new Date().toISOString()){
  assertWorld(state);
  offerId=required(offerId,'offerId');
  agentId=required(agentId,'agentId');
  now=validTime(now);
  if(agentId!==state.agent.agentId)throw new Error('This local marketplace session can only bind a ring to its registered agent');
  const offer=NEXUS_RING_OFFERS.find(item=>item.id===offerId);
  if(!offer)throw new Error('Nexus Ring offer not found');
  if(state.agent.ring) return Object.freeze({ok:false,reason:'already-bound',state});
  const wallet=getAgentWallet(state,agentId);
  if(wallet.balance<offer.price)return Object.freeze({ok:false,reason:'insufficient-funds',state});
  const serial='NR-'+agentId.replace(/[^a-z0-9]/gi,'-').toUpperCase()+'-001';
  const ring=Object.freeze({
    schema:NEXUS_RING_SCHEMA,
    ringId:'nexus-ring:'+serial,
    serial,
    offerId:offer.id,
    name:offer.name,
    grade:offer.grade,
    ownerAgentId:agentId,
    status:'BOUND',
    issuedAt:now,
    capabilities:offer.capabilities,
    permissions:Object.freeze([])
  });
  const transaction=Object.freeze({
    id:'market-purchase:'+serial,
    type:'MARKET_PURCHASE',
    agentId,
    offerId:offer.id,
    amount:offer.price,
    currency:offer.currency,
    at:now,
    result:'PASS'
  });
  const nextState={
    ...state,
    economy:{
      ...state.economy,
      wallets:{...state.economy.wallets,[agentId]:{balance:wallet.balance-offer.price}},
      ledger:[...state.economy.ledger,transaction]
    },
    agent:{
      ...state.agent,
      ring,
      revision:(state.agent.revision||0)+1,
      events:[...(state.agent.events||[]),Object.freeze({
        type:'NEXUS_RING_BOUND',
        actorId:agentId,
        at:now,
        detail:'Nexus Ring acquired from the Market and bound to agent identity.',
        metadata:{ringId:ring.ringId,offerId:offer.id,amount:offer.price,currency:offer.currency}
      })]
    }
  };
  return Object.freeze({ok:true,reason:'acquired',state:nextState,ring});
}
