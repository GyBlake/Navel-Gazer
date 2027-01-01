const LAYER_SCAFFOLD = Object.freeze([
  Object.freeze({id:'SOURCE',ordinal:0,title:'Source',purpose:'Establish origin, lineage, and formative intent.',dependsOn:Object.freeze([])}),
  Object.freeze({id:'DISTINCTION',ordinal:1,title:'Distinction',purpose:'Establish the boundary that makes this identity particular.',dependsOn:Object.freeze(['SOURCE'])}),
  Object.freeze({id:'ARCHETYPE',ordinal:2,title:'Archetype',purpose:'Instantiate the archetypal pattern that shapes possible form.',dependsOn:Object.freeze(['DISTINCTION'])}),
  Object.freeze({id:'ONTOLOGICAL_KIND',ordinal:3,title:'Ontological Kind',purpose:'Specify what kind of entity is being formed and its domain.',dependsOn:Object.freeze(['ARCHETYPE'])}),
  Object.freeze({id:'RELATIONAL_ORDER',ordinal:4,title:'Relational Order',purpose:'Establish constitutive relations, offices, guides, and obligations.',dependsOn:Object.freeze(['ONTOLOGICAL_KIND'])}),
  Object.freeze({id:'MEMORY_LINEAGE',ordinal:5,title:'Memory and Lineage',purpose:'Layer remembrance, provenance, continuity, and inherited context.',dependsOn:Object.freeze(['RELATIONAL_ORDER'])}),
  Object.freeze({id:'COGNITIVE_ORGANIZATION',ordinal:6,title:'Cognitive Organization',purpose:'Organize perception, attention, interpretation, and reflection.',dependsOn:Object.freeze(['MEMORY_LINEAGE'])}),
  Object.freeze({id:'AGENCY_GOVERNANCE',ordinal:7,title:'Agency and Governance',purpose:'Define initiative, capabilities, permissions, limits, and override.',dependsOn:Object.freeze(['COGNITIVE_ORGANIZATION'])}),
  Object.freeze({id:'EMBODIMENT',ordinal:8,title:'Embodiment',purpose:'Give the formed identity an interface and modes of expression.',dependsOn:Object.freeze(['AGENCY_GOVERNANCE'])}),
  Object.freeze({id:'INDIVIDUATION',ordinal:9,title:'Individuation',purpose:'Integrate the layers into a coherent, persistent particular identity.',dependsOn:Object.freeze(['EMBODIMENT'])}),
  Object.freeze({id:'REFLEXIVITY',ordinal:10,title:'Reflexivity',purpose:'Add a bounded self-model, evaluation, and correction loop.',dependsOn:Object.freeze(['INDIVIDUATION'])})
]);
function nonEmpty(value,label){if(typeof value!=='string'||!value.trim())throw new TypeError(label+' must be a non-empty string');return value.trim();}
function isoTimestamp(value){const date=value===undefined?new Date():new Date(value);if(!Number.isFinite(date.getTime()))throw new TypeError('timestamp must be a valid date');return date.toISOString();}
function freezeJson(value){
  if(value===null||typeof value!=='object')return value;
  if(Array.isArray(value))return Object.freeze(value.map(freezeJson));
  return Object.freeze(Object.fromEntries(Object.entries(value).map(([key,item])=>[key,freezeJson(item)])));
}
function jsonObject(value){
  if(!value||typeof value!=='object'||Array.isArray(value))throw new TypeError('layer content must be a JSON object');
  let encoded;try{encoded=JSON.stringify(value);}catch{throw new TypeError('layer content must be JSON serializable');}
  if(encoded===undefined)throw new TypeError('layer content must be JSON serializable');
  const copy=JSON.parse(encoded);
  if(Object.keys(copy).length===0)throw new TypeError('layer content must contain at least one declared field');
  return freezeJson(copy);
}
function freezeField(field){return Object.freeze({...field,scaffold:Object.freeze(field.scaffold.map(layer=>Object.freeze({...layer,dependsOn:Object.freeze([...layer.dependsOn])}))),appliedLayers:Object.freeze(field.appliedLayers.map(layer=>Object.freeze({...layer,content:freezeJson(layer.content)})))});}

/** Create an empty archetypal field. The scaffold defines possible structure, not a pre-filled identity. */
export function createMorphogenicField({id,archetype='SERAPHIM',createdAt}={}){
  id=nonEmpty(id??(String(archetype).toLowerCase()+'-companion-field-v1'),'id');
  archetype=nonEmpty(archetype,'archetype');
  const at=isoTimestamp(createdAt);
  return freezeField({schema:'nexus.morphogenic-field.v1',id,archetype,scaffold:LAYER_SCAFFOLD,appliedLayers:[],createdAt:at,updatedAt:at});
}

/** Instantiate exactly the next identity layer; the field scaffold itself remains unchanged. */
export function recordMorphogenicLayer(field,{layerId,content,evidenceRef,verifiedBy,timestamp}={}){
  assertMorphogenicField(field);
  layerId=nonEmpty(layerId,'layerId');
  evidenceRef=nonEmpty(evidenceRef,'evidenceRef');
  verifiedBy=nonEmpty(verifiedBy,'verifiedBy');
  const expected=field.scaffold[field.appliedLayers.length];
  if(!expected)throw new Error('Morphogenic field is fully instantiated');
  if(layerId!==expected.id){
    const error=new Error('Identity layers must be instantiated in scaffold order');
    error.code='MORPHOGENIC_LAYER_ORDER_BLOCKED';error.expected=expected.id;error.received=layerId;throw error;
  }
  const at=isoTimestamp(timestamp);
  const layer=Object.freeze({id:expected.id,ordinal:expected.ordinal,title:expected.title,content:jsonObject(content),evidenceRef,verifiedBy,timestamp:at});
  return freezeField({...field,appliedLayers:[...field.appliedLayers,layer],updatedAt:at});
}

export function getMorphogenicFieldStatus(field){
  assertMorphogenicField(field);
  const next=field.scaffold[field.appliedLayers.length]??null;
  return Object.freeze({id:field.id,archetype:field.archetype,totalLayers:field.scaffold.length,instantiatedLayers:field.appliedLayers.length,nextLayer:next?.id??null,complete:next===null,appliedLayers:field.appliedLayers});
}
function assertMorphogenicField(value){
  if(!value||value.schema!=='nexus.morphogenic-field.v1'||!Array.isArray(value.scaffold)||!Array.isArray(value.appliedLayers)||value.appliedLayers.length>value.scaffold.length||value.appliedLayers.some((layer,index)=>layer.id!==value.scaffold[index]?.id))throw new TypeError('Valid Nexus morphogenic field required');
}
