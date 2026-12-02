import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import {
  createCliAnythingBridge,
  validateCliAnythingConfig
} from '../src/cli-anything-bridge.mjs';

function config(overrides={}) {
  return {
    schema:'nexus.cli-anything-bridge.v1',
    harnesses:[{
      id:'blender',
      name:'Blender',
      executable:'/opt/cli-anything-blender',
      cwd:'/workspace/project',
      argsPrefix:['--json'],
      operations:[{
        name:'blender_render',
        description:'Render the approved scene to an output file.',
        inputSchema:{
          type:'object',
          properties:{
            scene:{type:'string',minLength:1,maxLength:128},
            output:{type:'string',minLength:1,maxLength:1024}
          },
          required:['scene','output'],
          additionalProperties:false
        },
        argv:['render',{literal:'unused'}]
      }]
    }],
    ...overrides
  };
}

function validConfig() {
  const value=config();
  value.harnesses[0].operations[0].argv=[
    'render',
    {flag:'--scene',input:'scene'},
    {flag:'--output',input:'output'}
  ];
  return value;
}

function fakeChild({stdout='',stderr='',exitCode=0,signal=null,hold=false}={}) {
  const child=new EventEmitter();
  child.stdout=new EventEmitter();
  child.stderr=new EventEmitter();
  child.killed=false;
  child.kill=()=>{
    child.killed=true;
    setImmediate(()=>child.emit('close',null,'SIGTERM'));
    return true;
  };
  if (!hold) {
    setImmediate(()=>{
      if (stdout) child.stdout.emit('data',Buffer.from(stdout));
      if (stderr) child.stderr.emit('data',Buffer.from(stderr));
      child.emit('close',exitCode,signal);
    });
  }
  return child;
}

test('validates the versioned bridge manifest and rejects unsafe executable paths',()=>{
  const normalized=validateCliAnythingConfig(validConfig());
  assert.equal(normalized.schema,'nexus.cli-anything-bridge.v1');
  assert.equal(normalized.harnesses[0].operations[0].name,'blender_render');
  const unsafe=validConfig();
  unsafe.harnesses[0].executable='cli-anything-blender';
  assert.throws(()=>validateCliAnythingConfig(unsafe),/absolute path/);
});

test('exposes configured harness operations as MCP tools',()=>{
  const bridge=createCliAnythingBridge({config:validConfig(),spawnImpl:()=>fakeChild()});
  const tools=bridge.listTools();
  assert.equal(tools.length,1);
  assert.equal(tools[0].name,'blender_render');
  assert.equal(tools[0].inputSchema.additionalProperties,false);
});

test('validates inputs and invokes only the fixed executable with shell disabled',async()=>{
  let invocation;
  const bridge=createCliAnythingBridge({
    config:validConfig(),
    sourceEnv:{PATH:'/usr/bin',HOME:'/home/test',PRIVATE_TOKEN:'not-forwarded'},
    spawnImpl:(command,args,options)=>{
      invocation={command,args,options};
      return fakeChild({stdout:'render complete'});
    }
  });
  const result=await bridge.callTool('blender_render',{
    scene:'scene-01',
    output:'; touch /tmp/should-not-run'
  });
  assert.equal(invocation.command,'/opt/cli-anything-blender');
  assert.deepEqual(invocation.args,[
    '--json','render','--scene','scene-01','--output','; touch /tmp/should-not-run'
  ]);
  assert.equal(invocation.options.shell,false);
  assert.equal(invocation.options.cwd,'/workspace/project');
  assert.equal(invocation.options.env.PATH,'/usr/bin');
  assert.equal(Object.hasOwn(invocation.options.env,'PRIVATE_TOKEN'),false);
  assert.equal(result.content[0].text,'render complete');
  assert.equal(result.isError,false);
});

test('rejects missing required and undeclared input fields before spawning',async()=>{
  let calls=0;
  const bridge=createCliAnythingBridge({config:validConfig(),spawnImpl:()=>{calls++;return fakeChild();}});
  await assert.rejects(()=>bridge.callTool('blender_render',{scene:'scene-01'}),/input schema/);
  await assert.rejects(()=>bridge.callTool('blender_render',{
    scene:'scene-01',output:'out.mp4',command:'rm -rf /'
  }),/input schema/);
  assert.equal(calls,0);
});

test('JSON output is parsed into structured content',async()=>{
  const value=validConfig();
  value.harnesses[0].operations[0].outputFormat='json';
  const bridge=createCliAnythingBridge({
    config:value,
    spawnImpl:()=>fakeChild({stdout:'{"rendered":true,"frames":24}'})
  });
  const result=await bridge.callTool('blender_render',{scene:'s1',output:'out.mp4'});
  assert.deepEqual(result.structuredContent.data,{rendered:true,frames:24});
});

test('nonzero process exit is returned as an MCP tool error',async()=>{
  const bridge=createCliAnythingBridge({
    config:validConfig(),
    spawnImpl:()=>fakeChild({stderr:'render failed',exitCode:2})
  });
  const result=await bridge.callTool('blender_render',{scene:'s1',output:'out.mp4'});
  assert.equal(result.isError,true);
  assert.match(result.content[0].text,/render failed/);
  assert.equal(result.structuredContent.exitCode,2);
});

test('times out and terminates the child process',async()=>{
  const value=validConfig();
  value.harnesses[0].operations[0].timeoutMs=100;
  let child;
  const bridge=createCliAnythingBridge({
    config:value,
    spawnImpl:()=>{child=fakeChild({hold:true});return child;}
  });
  await assert.rejects(
    ()=>bridge.callTool('blender_render',{scene:'s1',output:'out.mp4'}),
    error=>error.code==='CLI_ANYTHING_TIMEOUT'
  );
  assert.equal(child.killed,true);
});

test('terminates a process that exceeds the stdout limit',async()=>{
  const value=validConfig();
  value.harnesses[0].operations[0].maxOutputBytes=1024;
  let child;
  const bridge=createCliAnythingBridge({
    config:value,
    spawnImpl:()=>{child=fakeChild({stdout:'x'.repeat(1025)});return child;}
  });
  await assert.rejects(
    ()=>bridge.callTool('blender_render',{scene:'s1',output:'out.mp4'}),
    error=>error.code==='CLI_ANYTHING_OUTPUT_LIMIT'
  );
  assert.equal(child.killed,true);
});

test('implements the MCP initialize, list, call, and notification flow',async()=>{
  const bridge=createCliAnythingBridge({
    config:validConfig(),
    spawnImpl:()=>fakeChild({stdout:'ok'})
  });
  const initialized=await bridge.handleMessage({jsonrpc:'2.0',id:1,method:'initialize',params:{}});
  assert.equal(initialized.result.serverInfo.name,'nexus-cli-anything-bridge');
  const listed=await bridge.handleMessage({jsonrpc:'2.0',id:2,method:'tools/list',params:{}});
  assert.equal(listed.result.tools[0].name,'blender_render');
  const called=await bridge.handleMessage({
    jsonrpc:'2.0',id:3,method:'tools/call',
    params:{name:'blender_render',arguments:{scene:'s1',output:'out.mp4'}}
  });
  assert.equal(called.result.content[0].text,'ok');
  const notification=await bridge.handleMessage({jsonrpc:'2.0',method:'notifications/initialized'});
  assert.equal(notification,null);
});

test('rejects duplicate harness tools and invalid flag templates',()=>{
  const duplicate=validConfig();
  duplicate.harnesses.push({...duplicate.harnesses[0],id:'blender-copy'});
  assert.throws(()=>validateCliAnythingConfig(duplicate),/globally unique/);
  const invalid=validConfig();
  invalid.harnesses[0].operations[0].argv=[{flag:'--bad flag',input:'scene'}];
  assert.throws(()=>validateCliAnythingConfig(invalid),/simple command-line flag/);
});

test('rejects argv templates that reference undeclared input fields',()=>{
  const invalid=validConfig();
  invalid.harnesses[0].operations[0].argv.push({flag:'--unknown',input:'notDeclared'});
  assert.throws(()=>validateCliAnythingConfig(invalid),/not declared in inputSchema/);
});

test('blocks option-like values passed after a separate flag',async()=>{
  const bridge=createCliAnythingBridge({config:validConfig(),spawnImpl:()=>fakeChild()});
  await assert.rejects(
    ()=>bridge.callTool('blender_render',{scene:'--help',output:'out.mp4'}),
    /must not begin with a hyphen/
  );
});
