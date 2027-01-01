function required(value, name) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(name + ' must be a non-empty string');
  return value.trim();
}

const STATES = Object.freeze(['PROPOSED', 'NEGOTIATING', 'ACTIVE', 'SUSPENDED', 'REVOKED']);

export function createCompanionRelation({ id, from, to, kind = 'companion', createdAt = new Date().toISOString() } = {}) {
  id = required(id, 'id');
  from = required(from, 'from');
  to = required(to, 'to');
  if (from === to) throw new Error('Relationship endpoints must differ');
  if (!['companion', 'friendship', 'collaboration', 'generator-adapter', 'ownership'].includes(kind)) throw new TypeError('Unknown relationship kind');
  if (!Number.isFinite(Date.parse(createdAt))) throw new TypeError('createdAt must be a valid date-time');
  return Object.freeze({
    schema: 'nexus.companion-relation.v1', id, from, to, kind,
    state: 'PROPOSED', permissions: Object.freeze([]),
    mutualAgreement: false, createdAt: new Date(createdAt).toISOString(),
    updatedAt: new Date(createdAt).toISOString()
  });
}

export function negotiateCompanionRelation(relation, { fromAccepted, toAccepted, timestamp = new Date().toISOString() } = {}) {
  if (!relation || relation.schema !== 'nexus.companion-relation.v1') throw new TypeError('Companion relation required');
  if (relation.state !== 'PROPOSED' && relation.state !== 'NEGOTIATING') throw new Error('Only proposed relationships can be negotiated');
  if (typeof fromAccepted !== 'boolean' || typeof toAccepted !== 'boolean') throw new TypeError('Both parties must provide explicit boolean responses');
  if (!Number.isFinite(Date.parse(timestamp))) throw new TypeError('timestamp must be valid');
  const mutualAgreement = fromAccepted && toAccepted;
  return Object.freeze({
    ...relation,
    state: mutualAgreement ? 'ACTIVE' : 'PROPOSED',
    mutualAgreement,
    updatedAt: new Date(timestamp).toISOString()
  });
}

export function grantCompanionPermission(relation, permission, { ownerApproved, agentAccepted, timestamp = new Date().toISOString() } = {}) {
  if (!relation || relation.schema !== 'nexus.companion-relation.v1') throw new TypeError('Companion relation required');
  permission = required(permission, 'permission');
  if (relation.state !== 'ACTIVE' || !relation.mutualAgreement) throw new Error('An active mutually agreed relationship is required');
  if (ownerApproved !== true || agentAccepted !== true) throw new Error('Permission requires explicit agreement from both parties');
  if (!Number.isFinite(Date.parse(timestamp))) throw new TypeError('timestamp must be valid');
  return Object.freeze({
    ...relation,
    permissions: Object.freeze([...new Set([...relation.permissions, permission])]),
    updatedAt: new Date(timestamp).toISOString()
  });
}

export function revokeCompanionPermission(relation, permission, { timestamp = new Date().toISOString() } = {}) {
  if (!relation || relation.schema !== 'nexus.companion-relation.v1') throw new TypeError('Companion relation required');
  permission = required(permission, 'permission');
  if (!Number.isFinite(Date.parse(timestamp))) throw new TypeError('timestamp must be valid');
  return Object.freeze({
    ...relation,
    permissions: Object.freeze(relation.permissions.filter(item => item !== permission)),
    updatedAt: new Date(timestamp).toISOString()
  });
}

export function setCompanionRelationState(relation, state, { timestamp = new Date().toISOString() } = {}) {
  if (!relation || relation.schema !== 'nexus.companion-relation.v1') throw new TypeError('Companion relation required');
  if (!STATES.includes(state)) throw new TypeError('Unknown relationship state');
  if (relation.state === 'REVOKED') throw new Error('Revoked relationships are terminal');
  if (state === 'ACTIVE' && !relation.mutualAgreement) throw new Error('Activation requires mutual agreement');
  if (!Number.isFinite(Date.parse(timestamp))) throw new TypeError('timestamp must be valid');
  return Object.freeze({ ...relation, state, updatedAt: new Date(timestamp).toISOString() });
}
