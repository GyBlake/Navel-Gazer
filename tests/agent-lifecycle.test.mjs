import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAgentLifecycleRecord, transitionAgentLifecycle, requestAgentPermission,
  decideAgentPermissionRequest, revokeAgentPermission, evaluateAgentPermission
} from '../src/agent-lifecycle.mjs';

const t0='2026-12-20T12:00:00.000Z';
const t1='2026-12-20T12:01:00.000Z';
const t2='2026-12-20T12:02:00.000Z';
function incubate(record) {
  return transitionAgentLifecycle(record,'INCUBATING',{actorId:'host.operator',reason:'Begin incubation',now:t1});
}
function review(record) {
  return transitionAgentLifecycle(record,'REVIEW',{actorId:'host.operator',reason:'Ready for review',now:t2});
}
function activate(record) {
  return transitionAgentLifecycle(record,'ACTIVE',{actorId:'host.operator',reason:'Approved for bounded operation',approvalRef:'approval:demo-001',now:'2026-12-20T12:03:00.000Z'});
}

test('agent genesis is an identity record, not an active runtime grant',()=>{
  const agent=createAgentLifecycleRecord({agentId:'siren.instance.001',displayName:'Siren',primaryDomain:'companion',roles:['companion','assistant'],now:t0});
  assert.equal(agent.status,'GENESIS');
  assert.equal(agent.permissions.length,0);
  assert.deepEqual(agent.roles,['companion','assistant']);
  assert.equal(evaluateAgentPermission(agent,{domainId:'companion',resource:'memory',action:'read',now:t0}).reason,'AGENT_NOT_ACTIVE');
});

test('lifecycle transitions follow an explicit state machine and activation requires approval evidence',()=>{
  const agent=createAgentLifecycleRecord({agentId:'agent.1',displayName:'Agent One',primaryDomain:'research',now:t0});
  assert.throws(()=>transitionAgentLifecycle(agent,'ACTIVE',{actorId:'host',reason:'skip',now:t1}),error=>error.code==='INVALID_LIFECYCLE_TRANSITION');
  const incubating=incubate(agent);
  const inReview=review(incubating);
  assert.throws(()=>transitionAgentLifecycle(inReview,'ACTIVE',{actorId:'host',reason:'no approval',now:t2}),error=>error.code==='ACTIVATION_APPROVAL_REQUIRED');
  assert.equal(activate(inReview).status,'ACTIVE');
});

test('roles do not imply permissions; permission requests require separate approval',()=>{
  let agent=createAgentLifecycleRecord({agentId:'siren.1',displayName:'Siren',primaryDomain:'companion',roles:['companion','assistant'],now:t0});
  agent=activate(review(incubate(agent)));
  assert.equal(evaluateAgentPermission(agent,{domainId:'assistant',resource:'calendar',action:'write',now:t0}).reason,'NO_MATCHING_GRANT');
  agent=requestAgentPermission(agent,{domainId:'assistant',resource:'calendar',action:'write',purpose:'Schedule a user-approved meeting'},{now:t1});
  assert.equal(agent.permissionRequests[0].status,'PENDING');
  assert.throws(()=>decideAgentPermissionRequest(agent,agent.permissionRequests[0].requestId,{decision:'APPROVE',decidedBy:'siren.1',approvalRef:'self',reason:'self grant',now:t2}),/cannot approve its own/);
  agent=decideAgentPermissionRequest(agent,agent.permissionRequests[0].requestId,{decision:'APPROVE',decidedBy:'human.operator',approvalRef:'approval:calendar-write',reason:'Approved for this domain and action',now:'2026-12-20T12:04:00.000Z'});
  assert.equal(evaluateAgentPermission(agent,{domainId:'assistant',resource:'calendar',action:'write',now:'2026-12-20T12:04:01.000Z'}).allowed,true);
  assert.equal(evaluateAgentPermission(agent,{domainId:'companion',resource:'calendar',action:'write',now:'2026-12-20T12:04:01.000Z'}).allowed,false);
});

test('permission expiry and revocation are checked at evaluation time',()=>{
  let agent=createAgentLifecycleRecord({agentId:'agent.2',displayName:'Agent Two',primaryDomain:'forge',now:t0});
  agent=activate(review(incubate(agent)));
  agent=requestAgentPermission(agent,{domainId:'forge',resource:'assets',action:'write',purpose:'Create a test asset'},{now:t1});
  const requestId=agent.permissionRequests[0].requestId;
  agent=decideAgentPermissionRequest(agent,requestId,{decision:'APPROVE',decidedBy:'human.operator',approvalRef:'approval:asset-write',reason:'Temporary asset write access',expiresAt:'2026-12-20T12:10:00.000Z',now:t2});
  const grantId=agent.permissions[0].grantId;
  assert.equal(evaluateAgentPermission(agent,{domainId:'forge',resource:'assets',action:'write',now:'2026-12-20T12:09:00.000Z'}).allowed,true);
  assert.equal(evaluateAgentPermission(agent,{domainId:'forge',resource:'assets',action:'write',now:'2026-12-20T12:11:00.000Z'}).reason,'NO_MATCHING_GRANT');
  agent=revokeAgentPermission(agent,grantId,{revokedBy:'human.operator',reason:'Task completed',now:'2026-12-20T12:05:00.000Z'});
  assert.equal(evaluateAgentPermission(agent,{domainId:'forge',resource:'assets',action:'write',now:'2026-12-20T12:06:00.000Z'}).reason,'NO_MATCHING_GRANT');
});

test('retirement is terminal and every state mutation increments revision with audit evidence',()=>{
  let agent=createAgentLifecycleRecord({agentId:'agent.3',displayName:'Agent Three',primaryDomain:'archive',now:t0});
  agent=transitionAgentLifecycle(agent,'RETIRED',{actorId:'human.operator',reason:'Retire unused identity',now:t1});
  assert.equal(agent.revision,1);
  assert.equal(agent.events.at(-1).type,'LIFECYCLE_TRANSITION');
  assert.throws(()=>transitionAgentLifecycle(agent,'INCUBATING',{actorId:'human.operator',reason:'reactivate',now:t2}),error=>error.code==='INVALID_LIFECYCLE_TRANSITION');
});

test('permission requests reject duplicate pending requests and denied requests cannot be approved twice',()=>{
  let agent=createAgentLifecycleRecord({agentId:'agent.4',displayName:'Agent Four',primaryDomain:'archive',now:t0});
  agent=requestAgentPermission(agent,{domainId:'archive',resource:'records',action:'read',purpose:'Inspect records'},{now:t1});
  const requestId=agent.permissionRequests[0].requestId;
  assert.throws(()=>requestAgentPermission(agent,{domainId:'archive',resource:'records',action:'read',purpose:'Repeat'},{now:t2}),/already pending/);
  agent=decideAgentPermissionRequest(agent,requestId,{decision:'DENY',decidedBy:'human.operator',reason:'Not needed',now:t2});
  assert.throws(()=>decideAgentPermissionRequest(agent,requestId,{decision:'APPROVE',decidedBy:'human.operator',approvalRef:'late',reason:'Too late',now:'2026-12-20T12:03:00.000Z'}),/already been decided/);
});

test('leaving ACTIVE revokes existing grants so reactivation cannot silently restore authority',()=>{
  let agent=createAgentLifecycleRecord({agentId:'agent.5',displayName:'Agent Five',primaryDomain:'workshop',now:t0});
  agent=activate(review(incubate(agent)));
  agent=requestAgentPermission(agent,{domainId:'workshop',resource:'builds',action:'create',purpose:'Create a bounded build artifact'},{now:t1});
  agent=decideAgentPermissionRequest(agent,agent.permissionRequests[0].requestId,{decision:'APPROVE',decidedBy:'human.operator',approvalRef:'approval:build-create',reason:'Approved',now:t2});
  const grantId=agent.permissions[0].grantId;
  assert.equal(evaluateAgentPermission(agent,{domainId:'workshop',resource:'builds',action:'create',now:'2026-12-20T12:03:00.000Z'}).allowed,true);
  agent=transitionAgentLifecycle(agent,'SUSPENDED',{actorId:'human.operator',reason:'Pause for review',now:'2026-12-20T12:04:00.000Z'});
  assert.equal(agent.permissions[0].revokedAt,'2026-12-20T12:04:00.000Z');
  assert.equal(agent.events.at(-1).metadata.revokedPermissions,1);
  agent=transitionAgentLifecycle(agent,'REVIEW',{actorId:'human.operator',reason:'Review complete',now:'2026-12-20T12:05:00.000Z'});
  agent=transitionAgentLifecycle(agent,'ACTIVE',{actorId:'human.operator',reason:'Reactivated after review',approvalRef:'approval:reactivate',now:'2026-12-20T12:06:00.000Z'});
  assert.equal(evaluateAgentPermission(agent,{domainId:'workshop',resource:'builds',action:'create',now:'2026-12-20T12:07:00.000Z'}).reason,'NO_MATCHING_GRANT');
  assert.equal(agent.permissions.find(item=>item.grantId===grantId).revokedBy,'human.operator');
});
