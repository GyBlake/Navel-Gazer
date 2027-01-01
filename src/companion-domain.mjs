function required(value, name) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(name + ' must be a non-empty string');
  return value.trim();
}
function slug(value, name) {
  value = required(value, name).toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]*$/.test(value)) throw new TypeError(name + ' must be a lowercase domain slug');
  return value;
}

export function createCompanionDomain({ domainId, ownerId, entityId, visibility = 'private' } = {}) {
  domainId = slug(domainId, 'domainId');
  ownerId = required(ownerId, 'ownerId');
  entityId = required(entityId, 'entityId');
  if (!['private', 'shared', 'public'].includes(visibility)) throw new TypeError('Unknown visibility');
  return Object.freeze({
    schema: 'nexus.companion-domain.v1',
    domainId, ownerId, entityId,
    uri: 'nexus://domains/' + domainId,
    visibility,
    state: 'LOCAL_UNREGISTERED',
    permissions: Object.freeze(['owner:read', 'owner:write', 'owner:export', 'owner:revoke']),
    continuity: Object.freeze({
      identityRef: 'evs://' + entityId,
      memoryExportable: true,
      lineagePreserved: true,
      lastRevision: 1
    })
  });
}

export function grantDomainPermission(domain, permission, { ownerApproved } = {}) {
  if (!domain || domain.schema !== 'nexus.companion-domain.v1') throw new TypeError('Companion domain required');
  permission = required(permission, 'permission');
  if (ownerApproved !== true) throw new Error('Domain owner approval is required');
  if (domain.state === 'REVOKED' || domain.state === 'SUSPENDED') throw new Error('Domain cannot grant permissions in its current state');
  return Object.freeze({ ...domain, permissions: Object.freeze([...new Set([...domain.permissions, permission])]) });
}

export function revokeDomainPermission(domain, permission, { ownerApproved } = {}) {
  if (!domain || domain.schema !== 'nexus.companion-domain.v1') throw new TypeError('Companion domain required');
  permission = required(permission, 'permission');
  if (ownerApproved !== true) throw new Error('Domain owner approval is required');
  return Object.freeze({ ...domain, permissions: Object.freeze(domain.permissions.filter(item => item !== permission)) });
}

export function exportDomainContinuity(domain, { requesterId } = {}) {
  if (!domain || domain.schema !== 'nexus.companion-domain.v1') throw new TypeError('Companion domain required');
  if (requesterId !== domain.ownerId || !domain.permissions.includes('owner:export')) throw new Error('Domain export is not authorized');
  return Object.freeze({
    schema: 'nexus.companion-domain-continuity.v1',
    domainId: domain.domainId,
    entityId: domain.entityId,
    identityRef: domain.continuity.identityRef,
    lineagePreserved: true,
    exportedAt: null,
    note: 'State and memory payloads must be supplied by their governed stores; this manifest does not contain private memory.'
  });
}
