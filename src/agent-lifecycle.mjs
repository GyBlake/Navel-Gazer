const STATES = Object.freeze(['GENESIS','INCUBATING','REVIEW','ACTIVE','DORMANT','SUSPENDED','RETIRED']);
const TRANSITIONS = Object.freeze({
  GENESIS: Object.freeze(['INCUBATING','RETIRED']),
  INCUBATING: Object.freeze(['REVIEW','DORMANT','RETIRED']),
  REVIEW: Object.freeze(['ACTIVE','INCUBATING','SUSPENDED','RETIRED']),
  ACTIVE: Object.freeze(['DORMANT','REVIEW','SUSPENDED']),
  DORMANT: Object.freeze(['INCUBATING','RETIRED']),
  SUSPENDED: Object.freeze(['REVIEW','RETIRED']),
  RETIRED: Object.freeze([])
});

function required(value, name) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(name + ' must be a non-empty string');
  return value.trim();
}
function stringList(value, name) {
  if (!Array.isArray(value) || value.some(item => typeof item !== 'string' || !item.trim())) {
    throw new TypeError(name + ' must be an array of non-empty strings');
  }
  const list = value.map(item => item.trim());
  if (new Set(list).size !== list.length) throw new TypeError(name + ' must not contain duplicates');
  return list;
}
function timestamp(value, name) {
  const result = required(value, name);
  if (!Number.isFinite(Date.parse(result))) throw new TypeError(name + ' must be a valid timestamp');
  return result;
}
function assertRecord(record) {
  if (!record || record.schema !== 'nexus.agent-lifecycle.v1' || !STATES.includes(record.status)) {
    throw new TypeError('Valid Nexus agent lifecycle record required');
  }
}
function event(type, actorId, detail, at, metadata={}) {
  return Object.freeze({ type, actorId, detail, at, metadata:Object.freeze({...metadata}) });
}
function nextRecord(record, patch, newEvent) {
  return Object.freeze({
    ...record,
    ...patch,
    revision:record.revision + 1,
    updatedAt:newEvent.at,
    events:Object.freeze([...record.events,newEvent])
  });
}

export function createAgentLifecycleRecord({
  agentId, displayName, primaryDomain, roles=[], now=new Date().toISOString()
}={}) {
  agentId=required(agentId,'agentId');
  displayName=required(displayName,'displayName');
  primaryDomain=required(primaryDomain,'primaryDomain');
  roles=stringList(roles,'roles');
  now=timestamp(now,'now');
  return Object.freeze({
    schema:'nexus.agent-lifecycle.v1',
    agentId, displayName, primaryDomain,
    roles:Object.freeze(roles),
    status:'GENESIS',
    revision:0,
    createdAt:now,
    updatedAt:now,
    permissions:Object.freeze([]),
    permissionRequests:Object.freeze([]),
    events:Object.freeze([event('AGENT_GENESIS',agentId,'Agent identity instantiated',now,{primaryDomain})])
  });
}

export function transitionAgentLifecycle(record, nextStatus, {
  actorId, reason, approvalRef=null, now=new Date().toISOString()
}={}) {
  assertRecord(record);
  actorId=required(actorId,'actorId');
  reason=required(reason,'reason');
  now=timestamp(now,'now');
  if (!STATES.includes(nextStatus)) throw new TypeError('Unknown lifecycle status: '+nextStatus);
  if (!TRANSITIONS[record.status].includes(nextStatus)) {
    const error=new Error('Invalid lifecycle transition: '+record.status+' -> '+nextStatus);
    error.code='INVALID_LIFECYCLE_TRANSITION';
    throw error;
  }
  if (nextStatus==='ACTIVE' && (typeof approvalRef!=='string' || !approvalRef.trim())) {
    const error=new Error('Activation requires an external approval reference');
    error.code='ACTIVATION_APPROVAL_REQUIRED';
    throw error;
  }
  if (approvalRef!==null && approvalRef!==undefined) approvalRef=required(approvalRef,'approvalRef');
  const permissions=record.status==='ACTIVE' && nextStatus!=='ACTIVE'
    ? Object.freeze(record.permissions.map(grant=>grant.revokedAt?grant:Object.freeze({...grant,revokedAt:now,revokedBy:actorId})))
    : record.permissions;
  const revokedPermissions=permissions.filter((grant,index)=>grant.revokedAt && !record.permissions[index].revokedAt).length;
  const audit=event('LIFECYCLE_TRANSITION',actorId,reason,now,{from:record.status,to:nextStatus,approvalRef,revokedPermissions});
  return nextRecord(record,{status:nextStatus,permissions},audit);
}

export function requestAgentPermission(record, {
  domainId, resource, action, purpose
}={}, {requestedBy=record?.agentId, now=new Date().toISOString()}={}) {
  assertRecord(record);
  requestedBy=required(requestedBy,'requestedBy');
  now=timestamp(now,'now');
  domainId=required(domainId,'domainId');
  resource=required(resource,'resource');
  action=required(action,'action');
  purpose=required(purpose,'purpose');
  const duplicate=record.permissionRequests.some(request =>
    request.status==='PENDING' && request.domainId===domainId &&
    request.resource===resource && request.action===action);
  if (duplicate) throw new Error('An equivalent permission request is already pending');
  const requestId='permission-request-'+(record.permissionRequests.length+1);
  const request=Object.freeze({requestId,domainId,resource,action,purpose,requestedBy,requestedAt:now,status:'PENDING',decisionAt:null,decisionBy:null,approvalRef:null});
  const audit=event('PERMISSION_REQUESTED',requestedBy,purpose,now,{requestId,domainId,resource,action});
  return nextRecord(record,{
    permissionRequests:Object.freeze([...record.permissionRequests,request])
  },audit);
}

export function decideAgentPermissionRequest(record, requestId, {
  decision, decidedBy, approvalRef=null, reason, expiresAt=null, now=new Date().toISOString()
}={}) {
  assertRecord(record);
  requestId=required(requestId,'requestId');
  decidedBy=required(decidedBy,'decidedBy');
  reason=required(reason,'reason');
  now=timestamp(now,'now');
  if (!['APPROVE','DENY'].includes(decision)) throw new TypeError('decision must be APPROVE or DENY');
  const index=record.permissionRequests.findIndex(item=>item.requestId===requestId);
  if (index<0) throw new Error('Permission request not found');
  const request=record.permissionRequests[index];
  if (request.status!=='PENDING') throw new Error('Permission request has already been decided');
  if (decidedBy===record.agentId) throw new Error('An agent cannot approve its own permission request');
  if (decision==='APPROVE') {
    approvalRef=required(approvalRef,'approvalRef');
    if (expiresAt!==null) {
      expiresAt=timestamp(expiresAt,'expiresAt');
      if (Date.parse(expiresAt)<=Date.parse(now)) throw new RangeError('expiresAt must be in the future');
    }
  } else {
    approvalRef=null;
    expiresAt=null;
  }
  const updatedRequest=Object.freeze({...request,status:decision==='APPROVE'?'APPROVED':'DENIED',decisionAt:now,decisionBy:decidedBy,approvalRef});
  const requests=record.permissionRequests.slice();
  requests[index]=updatedRequest;
  const permissions=decision==='APPROVE'
    ? Object.freeze([...record.permissions,Object.freeze({
        grantId:'permission-grant-'+requestId,
        domainId:request.domainId,
        resource:request.resource,
        action:request.action,
        grantedAt:now,
        grantedBy:decidedBy,
        approvalRef,
        expiresAt,
        revokedAt:null,
        revokedBy:null
      })])
    : record.permissions;
  const audit=event(decision==='APPROVE'?'PERMISSION_GRANTED':'PERMISSION_DENIED',decidedBy,reason,now,{
    requestId,domainId:request.domainId,resource:request.resource,action:request.action,approvalRef,expiresAt
  });
  return nextRecord(record,{permissionRequests:Object.freeze(requests),permissions},audit);
}

export function revokeAgentPermission(record, grantId, {
  revokedBy, reason, now=new Date().toISOString()
}={}) {
  assertRecord(record);
  grantId=required(grantId,'grantId');
  revokedBy=required(revokedBy,'revokedBy');
  reason=required(reason,'reason');
  now=timestamp(now,'now');
  const index=record.permissions.findIndex(grant=>grant.grantId===grantId);
  if (index<0) throw new Error('Permission grant not found');
  const grant=record.permissions[index];
  if (grant.revokedAt) return record;
  const permissions=record.permissions.slice();
  permissions[index]=Object.freeze({...grant,revokedAt:now,revokedBy});
  const audit=event('PERMISSION_REVOKED',revokedBy,reason,now,{grantId,domainId:grant.domainId,resource:grant.resource,action:grant.action});
  return nextRecord(record,{permissions:Object.freeze(permissions)},audit);
}

export function evaluateAgentPermission(record, {
  domainId, resource, action, now=new Date().toISOString()
}={}) {
  assertRecord(record);
  now=timestamp(now,'now');
  if (record.status!=='ACTIVE') return Object.freeze({allowed:false,reason:'AGENT_NOT_ACTIVE'});
  const grant=record.permissions.find(item =>
    item.domainId===domainId && item.resource===resource && item.action===action &&
    !item.revokedAt && (!item.expiresAt || Date.parse(item.expiresAt)>Date.parse(now)));
  return grant
    ? Object.freeze({allowed:true,reason:'EXPLICIT_GRANT',grantId:grant.grantId})
    : Object.freeze({allowed:false,reason:'NO_MATCHING_GRANT'});
}

export const AGENT_LIFECYCLE_STATES=STATES;
export const AGENT_LIFECYCLE_TRANSITIONS=TRANSITIONS;
