import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLocalAppServer } from '../src/local-app-server.mjs';

async function withApp(run) {
  const dataDir=await mkdtemp(join(tmpdir(),'navel-gazer-app-'));
  const app=await createLocalAppServer({host:'127.0.0.1',port:0,dataDir,fetchImpl:async()=>{throw new Error('offline')}});
  const address=await app.listen();
  try { await run('http://127.0.0.1:'+address.port); }
  finally { await app.close(); await rm(dataDir,{recursive:true,force:true}); }
}

test('local app serves a hardened UI and reports offline model runner without failing',async()=>{
  await withApp(async base=>{
    const page=await fetch(base+'/');
    assert.equal(page.status,200);
    assert.match(page.headers.get('content-security-policy'),/default-src 'self'/);
    assert.match(await page.text(),/A personal assistant/i);
    const status=await (await fetch(base+'/api/status')).json();
    assert.equal(status.mode,'LOCAL_ONLY');
    assert.equal(status.ollamaConnected,false);
  });
});

test('local app enforces loopback endpoints, explicit memory consent, and conversation deletion',async()=>{
  await withApp(async base=>{
    const remote=await fetch(base+'/api/settings',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({endpoint:'https://example.com',model:'example:latest'})});
    assert.equal(remote.status,400);
    const memory=await fetch(base+'/api/memory',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({content:'not consented',kind:'fact'})});
    assert.equal(memory.status,400);
    const created=await (await fetch(base+'/api/conversations',{method:'POST',headers:{'content-type':'application/json'},body:'{}'})).json();
    const id=created.conversation.id;
    const deleted=await fetch(base+'/api/conversations/'+id,{method:'DELETE'});
    assert.equal(deleted.status,200);
    const missing=await fetch(base+'/api/conversations/'+id);
    assert.equal(missing.status,404);
  });
});

test('local app rejects cross-origin API requests and non-JSON writes',async()=>{
  await withApp(async base=>{
    const cross=await fetch(base+'/api/conversations',{headers:{origin:'https://evil.example'}});
    assert.equal(cross.status,403);
    const invalid=await fetch(base+'/api/conversations',{method:'POST',body:'{}'});
    assert.equal(invalid.status,415);
  });
});

test('personal model profile preferences are validated and persisted with local settings',async()=>{
  await withApp(async base=>{
    const profile={platform:'windows',ramGb:16,priority:'efficient',tasks:['coding','everyday'],toolsPreference:'mcp'};
    const saved=await fetch(base+'/api/settings',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model:'qwen3:8b',profile})});
    assert.equal(saved.status,200);
    assert.deepEqual((await saved.json()).profile,profile);
    const loaded=await (await fetch(base+'/api/settings')).json();
    assert.deepEqual(loaded.profile,profile);
    const invalid=await fetch(base+'/api/settings',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({profile:{...profile,toolsPreference:'unrestricted'}})});
    assert.equal(invalid.status,400);
  });
});

test('MCP registry requires explicit confirmation and does not launch servers on registration',async()=>{
  await withApp(async base=>{
    const headers={'content-type':'application/json'};
    const denied=await fetch(base+'/api/mcp/servers',{method:'POST',headers,body:JSON.stringify({name:'Local tool',command:'/trusted/tool',args:[]})});
    assert.equal(denied.status,400);
    const added=await fetch(base+'/api/mcp/servers',{method:'POST',headers,body:JSON.stringify({name:'Local tool',command:'/trusted/tool',args:[],confirmed:true})});
    assert.equal(added.status,201);
    const payload=await added.json();
    assert.equal(payload.server.connected,false);
    assert.deepEqual(payload.server.tools,[]);
    const listed=await (await fetch(base+'/api/mcp/servers')).json();
    assert.equal(listed.servers.length,1);
    assert.equal(listed.servers[0].id,payload.server.id);
  });
});

test('MCP audit API returns bounded, empty audit history before any tool call',async()=>{
  await withApp(async base=>{
    const response=await fetch(base+'/api/mcp/audit?limit=20');
    assert.equal(response.status,200);
    const payload=await response.json();
    assert.deepEqual(payload.records,[]);
  });
});

test('model proposal endpoint never proceeds without an authorized connected tool',async()=>{
  await withApp(async base=>{
    const response=await fetch(base+'/api/mcp/propose',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({prompt:'Please inspect my notes'})});
    assert.equal(response.status,409);
    const payload=await response.json();
    assert.match(payload.error,/authorize at least one tool/);
  });
});

test('model proposal endpoint rejects empty prompts',async()=>{
  await withApp(async base=>{
    const response=await fetch(base+'/api/mcp/propose',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({prompt:' '})});
    assert.equal(response.status,400);
  });
});

test('Nexus entry points serve all integrated 3D modules and keep private source inaccessible', async()=>{
 await withApp(async base=>{
  const atlas=await fetch(base+'/world.html');assert.equal(atlas.status,200);assert.match(await atlas.text(),/href="\/world3d.html"/);
  const world=await fetch(base+'/world3d.html');assert.equal(world.status,200);
  assert.match(world.headers.get('content-security-policy'),/script-src 'self' 'sha256-/);
  assert.doesNotMatch(world.headers.get('content-security-policy'),/unsafe-inline|jsdelivr/);
  for(const route of ['/world3d.mjs','/world3d-shamayim.mjs','/world3d-domains.mjs','/world3d-expansion.mjs','/world3d-rings.mjs','/world3d-assets.mjs','/world3d-graphics.mjs','/world3d-environment.mjs','/world3d-companions.mjs','/world3d-art.mjs','/world3d-private-companion.mjs','/world3d-runtime.mjs','/src/world-assets.mjs','/src/world-assets/glb.mjs']){
   const response=await fetch(base+route);assert.equal(response.status,200,route);assert.match(response.headers.get('content-type'),/javascript/);
  }
  for(const worldId of ['gate','agora','forge','market','archive','athenaeum','observatory','shamayim-harbor','workshop']){const manifest=await fetch(base+'/assets/worlds/'+worldId+'/manifest.json');assert.equal(manifest.status,200);const m=await manifest.json();assert.equal(m.worldId,worldId);const glb=await fetch(base+m.assets[0].uri);assert.equal(glb.status,200);assert.equal(glb.headers.get('content-type'),'model/gltf-binary');assert.equal(new DataView(await glb.arrayBuffer()).getUint32(0,true),0x46546c67);}
  for(const route of ['/src/memory.mjs','/package.json','/vendor/three/package.json','/assets/worlds/shamayim-harbor/../private.json','/vendor/three/build/does-not-exist.js'])assert.equal((await fetch(base+route)).status,404,route);
 });
});
