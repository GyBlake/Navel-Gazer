import { spawn as nodeSpawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { createInterface } from 'node:readline';

const TOOL_NAME_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/;
const ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/;
const ENV_NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const BASE_ENV = Object.freeze(['PATH', 'HOME', 'USERPROFILE', 'SYSTEMROOT', 'TMP', 'TEMP', 'LANG', 'LC_ALL']);
const MAX_HARNESSES = 64;
const MAX_TOOLS = 256;
const MAX_ARGUMENT_BYTES = 64_000;
const MAX_STDERR_BYTES = 64_000;
const DEFAULT_TIMEOUT_MS = 60_000;
const DEFAULT_MAX_OUTPUT_BYTES = 1_000_000;
const SUPPORTED_TYPES = new Set(['object', 'array', 'string', 'number', 'integer', 'boolean']);

function requiredString(value, name, maxLength = 256) {
  if (typeof value !== 'string' || !value.trim() || value.length > maxLength || value.includes('\0')) {
    throw new TypeError(name + ' must be a non-empty string of at most ' + maxLength + ' characters');
  }
  return value.trim();
}

function isPlainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function validateSchemaDefinition(schema, label = 'inputSchema') {
  if (!isPlainObject(schema) || schema.type !== 'object' || !isPlainObject(schema.properties)) {
    throw new TypeError(label + ' must be a JSON Schema object with type "object" and properties');
  }
  if (schema.additionalProperties === true) {
    throw new TypeError(label + ' must not allow additional properties');
  }
  if (schema.required !== undefined &&
      (!Array.isArray(schema.required) || schema.required.some(key => typeof key !== 'string'))) {
    throw new TypeError(label + '.required must be an array of strings');
  }
  for (const key of schema.required ?? []) {
    if (!Object.hasOwn(schema.properties, key)) throw new TypeError(label + ' requires an unknown property: ' + key);
  }
  for (const [key, property] of Object.entries(schema.properties)) {
    validatePropertySchema(property, label + '.properties.' + key);
  }
  return JSON.parse(JSON.stringify({ ...schema, additionalProperties: false }));
}

function validatePropertySchema(schema, label) {
  if (!isPlainObject(schema) || !SUPPORTED_TYPES.has(schema.type)) {
    throw new TypeError(label + ' has an unsupported or missing type');
  }
  if (schema.enum !== undefined && !Array.isArray(schema.enum)) throw new TypeError(label + '.enum must be an array');
  if (schema.type === 'object') {
    if (!isPlainObject(schema.properties ?? {})) throw new TypeError(label + '.properties must be an object');
    if (schema.additionalProperties === true) throw new TypeError(label + ' must not allow additional properties');
    if (schema.required !== undefined &&
        (!Array.isArray(schema.required) || schema.required.some(key => typeof key !== 'string'))) {
      throw new TypeError(label + '.required must be an array of strings');
    }
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(schema.properties ?? {}, key)) throw new TypeError(label + ' requires an unknown property: ' + key);
    }
    for (const [key, child] of Object.entries(schema.properties ?? {})) {
      validatePropertySchema(child, label + '.properties.' + key);
    }
  }
  if (schema.type === 'array') {
    if (!schema.items) throw new TypeError(label + '.items is required for arrays');
    validatePropertySchema(schema.items, label + '.items');
  }
  if (schema.pattern !== undefined) {
    if (typeof schema.pattern !== 'string' || schema.pattern.length > 512) throw new TypeError(label + '.pattern must be a short string');
    try { new RegExp(schema.pattern); } catch { throw new TypeError(label + '.pattern is invalid'); }
  }
  for (const key of ['minLength', 'maxLength', 'minItems', 'maxItems']) {
    if (schema[key] !== undefined && (!Number.isInteger(schema[key]) || schema[key] < 0)) {
      throw new TypeError(label + '.' + key + ' must be a non-negative integer');
    }
  }
  for (const key of ['minimum', 'maximum']) {
    if (schema[key] !== undefined && typeof schema[key] !== 'number') throw new TypeError(label + '.' + key + ' must be a number');
  }
}

function validateValue(value, schema, label) {
  const fail = () => { throw new TypeError(label + ' does not match its declared input schema'); };
  if (schema.enum && !schema.enum.some(candidate => Object.is(candidate, value))) fail();
  switch (schema.type) {
    case 'string':
      if (typeof value !== 'string') fail();
      if (schema.minLength !== undefined && value.length < schema.minLength) fail();
      if (schema.maxLength !== undefined && value.length > schema.maxLength) fail();
      if (schema.pattern !== undefined && !new RegExp(schema.pattern).test(value)) fail();
      return;
    case 'number':
      if (typeof value !== 'number' || !Number.isFinite(value)) fail();
      if (schema.minimum !== undefined && value < schema.minimum) fail();
      if (schema.maximum !== undefined && value > schema.maximum) fail();
      return;
    case 'integer':
      if (!Number.isSafeInteger(value)) fail();
      if (schema.minimum !== undefined && value < schema.minimum) fail();
      if (schema.maximum !== undefined && value > schema.maximum) fail();
      return;
    case 'boolean':
      if (typeof value !== 'boolean') fail();
      return;
    case 'array':
      if (!Array.isArray(value)) fail();
      if (schema.minItems !== undefined && value.length < schema.minItems) fail();
      if (schema.maxItems !== undefined && value.length > schema.maxItems) fail();
      value.forEach((item, index) => validateValue(item, schema.items, label + '[' + index + ']'));
      return;
    case 'object':
      if (!isPlainObject(value)) fail();
      for (const key of schema.required ?? []) if (!Object.hasOwn(value, key)) fail();
      for (const [key, item] of Object.entries(value)) {
        if (!Object.hasOwn(schema.properties ?? {}, key)) {
          if (schema.additionalProperties !== true) fail();
        } else {
          validateValue(item, schema.properties[key], label + '.' + key);
        }
      }
      return;
    default:
      fail();
  }
}

function normalizeArgTemplate(item, label) {
  if (typeof item === 'string') {
    if (item.length > 4096 || item.includes('\0')) throw new TypeError(label + ' contains an invalid literal argument');
    return item;
  }
  if (!isPlainObject(item)) throw new TypeError(label + ' must be a literal string or an input mapping');
  const input = requiredString(item.input, label + '.input', 128);
  const flag = item.flag === undefined ? null : requiredString(item.flag, label + '.flag', 128);
  if (flag !== null && !/^--?[a-zA-Z0-9][a-zA-Z0-9-]*$/.test(flag)) {
    throw new TypeError(label + '.flag must be a simple command-line flag');
  }
  const style = item.style ?? 'separate';
  if (!['separate', 'equals'].includes(style)) throw new TypeError(label + '.style must be "separate" or "equals"');
  if (flag === null && item.style !== undefined) throw new TypeError(label + '.style requires a flag');
  return Object.freeze({ input, flag, style });
}

function normalizeConfig(config) {
  if (!isPlainObject(config) || config.schema !== 'nexus.cli-anything-bridge.v1') {
    throw new TypeError('A nexus.cli-anything-bridge.v1 configuration is required');
  }
  if (!Array.isArray(config.harnesses) || config.harnesses.length < 1 || config.harnesses.length > MAX_HARNESSES) {
    throw new TypeError('harnesses must contain between 1 and ' + MAX_HARNESSES + ' entries');
  }
  const harnessIds = new Set();
  const toolNames = new Set();
  let toolCount = 0;
  const harnesses = config.harnesses.map((source, harnessIndex) => {
    const label = 'harnesses[' + harnessIndex + ']';
    if (!isPlainObject(source)) throw new TypeError(label + ' must be an object');
    const id = requiredString(source.id, label + '.id', 80);
    if (!ID_RE.test(id) || harnessIds.has(id)) throw new TypeError(label + '.id must be unique and use safe identifier characters');
    harnessIds.add(id);
    const name = requiredString(source.name, label + '.name', 120);
    const executable = requiredString(source.executable, label + '.executable', 2048);
    if (!isAbsolute(executable)) throw new TypeError(label + '.executable must be an absolute path');
    const cwd = requiredString(source.cwd, label + '.cwd', 2048);
    if (!isAbsolute(cwd)) throw new TypeError(label + '.cwd must be an absolute path');
    const argsPrefix = source.argsPrefix ?? [];
    if (!Array.isArray(argsPrefix) || argsPrefix.length > 64 ||
        argsPrefix.some(arg => typeof arg !== 'string' || arg.length > 4096 || arg.includes('\0'))) {
      throw new TypeError(label + '.argsPrefix must be an array of at most 64 strings');
    }
    const envPassthrough = source.envPassthrough ?? [];
    if (!Array.isArray(envPassthrough) ||
        envPassthrough.some(key => typeof key !== 'string' || !ENV_NAME_RE.test(key) || BASE_ENV.includes(key))) {
      throw new TypeError(label + '.envPassthrough contains an invalid or redundant environment variable name');
    }
    if (!Array.isArray(source.operations) || source.operations.length < 1) {
      throw new TypeError(label + '.operations must contain at least one operation');
    }
    const operations = source.operations.map((operation, operationIndex) => {
      const opLabel = label + '.operations[' + operationIndex + ']';
      if (!isPlainObject(operation)) throw new TypeError(opLabel + ' must be an object');
      const toolName = requiredString(operation.name, opLabel + '.name', 80);
      if (!TOOL_NAME_RE.test(toolName) || toolNames.has(toolName)) {
        throw new TypeError(opLabel + '.name must be globally unique and use safe MCP tool-name characters');
      }
      toolNames.add(toolName);
      toolCount += 1;
      if (toolCount > MAX_TOOLS) throw new RangeError('The bridge may expose at most ' + MAX_TOOLS + ' tools');
      const description = requiredString(operation.description, opLabel + '.description', 4000);
      const inputSchema = validateSchemaDefinition(operation.inputSchema, opLabel + '.inputSchema');
      if (!Array.isArray(operation.argv) || operation.argv.length > 64) {
        throw new TypeError(opLabel + '.argv must be an array of at most 64 argument templates');
      }
      const argv = operation.argv.map((item, index) => normalizeArgTemplate(item, opLabel + '.argv[' + index + ']'));
      for (const template of argv) {
        if (typeof template !== 'string' && !Object.hasOwn(inputSchema.properties, template.input)) {
          throw new TypeError(opLabel + '.argv references an input field that is not declared in inputSchema: ' + template.input);
        }
      }
      const outputFormat = operation.outputFormat ?? 'text';
      if (!['text', 'json'].includes(outputFormat)) throw new TypeError(opLabel + '.outputFormat must be "text" or "json"');
      const timeoutMs = operation.timeoutMs ?? DEFAULT_TIMEOUT_MS;
      if (!Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 600_000) {
        throw new TypeError(opLabel + '.timeoutMs must be between 100 and 600000');
      }
      const maxOutputBytes = operation.maxOutputBytes ?? DEFAULT_MAX_OUTPUT_BYTES;
      if (!Number.isInteger(maxOutputBytes) || maxOutputBytes < 1024 || maxOutputBytes > DEFAULT_MAX_OUTPUT_BYTES) {
        throw new TypeError(opLabel + '.maxOutputBytes must be between 1024 and ' + DEFAULT_MAX_OUTPUT_BYTES);
      }
      return Object.freeze({ name:toolName, description, inputSchema, argv:Object.freeze(argv), outputFormat, timeoutMs, maxOutputBytes });
    });
    return Object.freeze({
      id, name, executable, cwd,
      argsPrefix:Object.freeze([...argsPrefix]),
      envPassthrough:Object.freeze([...new Set(envPassthrough)]),
      operations:Object.freeze(operations)
    });
  });
  return Object.freeze({ schema:config.schema, harnesses:Object.freeze(harnesses) });
}

function validateToolInput(input, schema) {
  if (!isPlainObject(input)) throw new TypeError('Tool arguments must be a JSON object');
  const encoded = JSON.stringify(input);
  if (encoded === undefined || Buffer.byteLength(encoded, 'utf8') > MAX_ARGUMENT_BYTES) {
    throw new RangeError('Tool arguments must be JSON serializable and no larger than 64 KB');
  }
  const normalized = JSON.parse(encoded);
  validateValue(normalized, schema, 'arguments');
  return normalized;
}

function stringifyArgument(value) {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value === 'boolean') return String(value);
  throw new TypeError('CLI argument values must be strings, numbers, booleans, or arrays of those values');
}

function buildArgv(harness, operation, input) {
  const args = [...harness.argsPrefix];
  for (const template of operation.argv) {
    if (typeof template === 'string') {
      args.push(template);
      continue;
    }
    if (!Object.hasOwn(input, template.input)) continue;
    const value = input[template.input];
    if (template.flag && typeof value === 'boolean') {
      if (value) args.push(template.flag);
      continue;
    }
    const values = Array.isArray(value) ? value : [value];
    for (const item of values) {
      const rendered = stringifyArgument(item);
      if (template.flag && template.style === 'separate' && rendered.startsWith('-')) {
        throw new TypeError('A separate flag value must not begin with a hyphen; use style "equals" when appropriate');
      }
      if (template.flag && template.style === 'equals') args.push(template.flag + '=' + rendered);
      else {
        if (template.flag) args.push(template.flag);
        args.push(rendered);
      }
    }
  }
  if (args.length > 64 || args.some(arg => typeof arg !== 'string' || arg.length > 4096 || arg.includes('\0')) ||
      Buffer.byteLength(JSON.stringify(args), 'utf8') > MAX_ARGUMENT_BYTES) {
    throw new RangeError('Built command arguments exceed the bridge limits');
  }
  return args;
}

function childEnvironment(harness, sourceEnv) {
  const env = {};
  for (const key of BASE_ENV) if (typeof sourceEnv[key] === 'string') env[key] = sourceEnv[key];
  for (const key of harness.envPassthrough) {
    if (typeof sourceEnv[key] === 'string') env[key] = sourceEnv[key];
  }
  return env;
}

function runProcess({ harness, operation, args, spawnImpl, sourceEnv }) {
  return new Promise((resolve, reject) => {
    let child;
    try {
      child = spawnImpl(harness.executable, args, {
        cwd:harness.cwd,
        env:childEnvironment(harness, sourceEnv),
        shell:false,
        windowsHide:true,
        stdio:['ignore', 'pipe', 'pipe']
      });
    } catch (error) {
      error.code ??= 'CLI_ANYTHING_SPAWN_FAILED';
      reject(error);
      return;
    }
    if (!child?.stdout?.on || !child?.stderr?.on || typeof child.kill !== 'function' || typeof child.on !== 'function') {
      reject(Object.assign(new Error('Process adapter returned an invalid child process'), { code:'CLI_ANYTHING_SPAWN_FAILED' }));
      return;
    }

    const stdout = [];
    const stderr = [];
    let stdoutBytes = 0;
    let stderrBytes = 0;
    let settled = false;
    let timer;

    const finishError = error => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { child.kill(); } catch {}
      reject(error);
    };

    child.stdout.on('data', chunk => {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
      stdoutBytes += buffer.length;
      if (stdoutBytes > operation.maxOutputBytes) {
        finishError(Object.assign(new Error('CLI output exceeded the configured byte limit'), { code:'CLI_ANYTHING_OUTPUT_LIMIT' }));
        return;
      }
      stdout.push(buffer);
    });
    child.stderr.on('data', chunk => {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
      stderrBytes += buffer.length;
      if (stderrBytes <= MAX_STDERR_BYTES) stderr.push(buffer.subarray(0, Math.max(0, MAX_STDERR_BYTES - (stderrBytes - buffer.length))));
    });
    child.on('error', error => {
      error.code ??= 'CLI_ANYTHING_SPAWN_FAILED';
      finishError(error);
    });
    child.on('close', (exitCode, signal) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const stdoutText = Buffer.concat(stdout).toString('utf8');
      const stderrText = Buffer.concat(stderr).toString('utf8');
      const base = {
        exitCode: Number.isInteger(exitCode) ? exitCode : null,
        signal: signal ?? null,
        stdoutBytes,
        stderrBytes
      };
      if (operation.outputFormat === 'json') {
        try {
          const data = JSON.parse(stdoutText.trim());
          resolve({
            content:[{ type:'text', text:JSON.stringify(data) }],
            structuredContent:{ ...base, data },
            isError:exitCode !== 0
          });
        } catch {
          const text = stdoutText || stderrText || 'The harness did not return valid JSON output.';
          resolve({
            content:[{ type:'text', text }],
            structuredContent:base,
            isError:true
          });
        }
        return;
      }
      const text = [stdoutText, stderrText ? '[stderr]\n' + stderrText : ''].filter(Boolean).join('\n') ||
        'Harness exited with code ' + String(exitCode);
      resolve({
        content:[{ type:'text', text }],
        structuredContent:base,
        isError:exitCode !== 0
      });
    });

    timer = setTimeout(() => {
      finishError(Object.assign(new Error('CLI operation timed out after ' + operation.timeoutMs + ' ms'), { code:'CLI_ANYTHING_TIMEOUT' }));
    }, operation.timeoutMs);
  });
}

/**
 * Exposes explicitly configured CLI-Anything harness operations as MCP tools.
 * The executable, working directory, input schema, and argv templates are
 * host-owned configuration. Model input can fill declared values but cannot
 * choose an executable, working directory, shell, or arbitrary command line.
 */
export function createCliAnythingBridge({ config, spawnImpl=nodeSpawn, sourceEnv=process.env } = {}) {
  if (typeof spawnImpl !== 'function') throw new TypeError('spawnImpl must be a function');
  if (!sourceEnv || typeof sourceEnv !== 'object') throw new TypeError('sourceEnv must be an environment object');
  const normalized = normalizeConfig(config);
  const tools = new Map();
  for (const harness of normalized.harnesses) {
    for (const operation of harness.operations) tools.set(operation.name, { harness, operation });
  }

  return Object.freeze({
    listTools() {
      return [...tools.values()].map(({ harness, operation }) => ({
        name:operation.name,
        description:harness.name + ': ' + operation.description,
        inputSchema:JSON.parse(JSON.stringify(operation.inputSchema))
      }));
    },
    async callTool(name, rawArguments={}) {
      const entry = tools.get(name);
      if (!entry) throw Object.assign(new Error('Unknown CLI-Anything tool: ' + String(name)), { code:'CLI_ANYTHING_UNKNOWN_TOOL' });
      const input = validateToolInput(rawArguments, entry.operation.inputSchema);
      const args = buildArgv(entry.harness, entry.operation, input);
      return runProcess({ ...entry, args, spawnImpl, sourceEnv });
    },
    async handleMessage(message) {
      const id = message && Object.hasOwn(message, 'id') ? message.id : undefined;
      const response = result => ({ jsonrpc:'2.0', id, result });
      const error = (code, text) => ({ jsonrpc:'2.0', id, error:{ code, message:text } });
      if (!isPlainObject(message) || message.jsonrpc !== '2.0' || typeof message.method !== 'string') {
        return id === undefined ? null : error(-32600, 'Invalid JSON-RPC request');
      }
      if (message.method === 'notifications/initialized') return null;
      if (message.method === 'initialize') {
        return response({
          protocolVersion:'2025-03-26',
          capabilities:{ tools:{} },
          serverInfo:{ name:'nexus-cli-anything-bridge', version:'0.1.0' }
        });
      }
      if (message.method === 'ping') return response({});
      if (message.method === 'tools/list') return response({ tools:this.listTools() });
      if (message.method === 'tools/call') {
        if (!isPlainObject(message.params) || typeof message.params.name !== 'string') {
          return error(-32602, 'tools/call requires params.name');
        }
        try {
          return response(await this.callTool(message.params.name, message.params.arguments ?? {}));
        } catch (failure) {
          return response({
            content:[{ type:'text', text:String(failure?.message ?? 'CLI-Anything tool failed').slice(0, 4000) }],
            isError:true
          });
        }
      }
      if (id === undefined) return null;
      return error(-32601, 'Method not found: ' + message.method);
    }
  });
}

export async function serveCliAnythingBridge({
  configPath,
  input=process.stdin,
  output=process.stdout,
  spawnImpl=nodeSpawn,
  sourceEnv=process.env
} = {}) {
  if (typeof configPath !== 'string' || !configPath.trim()) throw new TypeError('configPath is required');
  const source = await readFile(configPath, 'utf8');
  let config;
  try { config = JSON.parse(source); }
  catch { throw new Error('CLI-Anything bridge configuration is not valid JSON'); }
  const bridge = createCliAnythingBridge({ config, spawnImpl, sourceEnv });
  const lines = createInterface({ input, crlfDelay:Infinity });
  const pending = new Set();

  function send(response) {
    if (response) output.write(JSON.stringify(response) + '\n');
  }

  for await (const line of lines) {
    let message;
    try { message = JSON.parse(line); }
    catch {
      send({ jsonrpc:'2.0', id:null, error:{ code:-32700, message:'Parse error' } });
      continue;
    }
    const task = bridge.handleMessage(message).then(send).catch(failure => {
      const id = message && Object.hasOwn(message, 'id') ? message.id : null;
      send({ jsonrpc:'2.0', id, error:{ code:-32603, message:String(failure?.message ?? 'Internal error').slice(0, 1000) } });
    });
    pending.add(task);
    task.finally(() => pending.delete(task));
  }
  await Promise.all(pending);
}

export { normalizeConfig as validateCliAnythingConfig };
