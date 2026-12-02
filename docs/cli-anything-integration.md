# CLI-Anything Integration

## Purpose

Nexus can expose selected CLI-Anything-generated application harnesses as local MCP tools. This is an adapter boundary, not a replacement orchestration system:

- CLI-Anything supplies software-specific, agent-operable command-line harnesses.
- This bridge presents explicitly configured harness operations as MCP tools.
- Navel Gazer's existing MCP manager handles server lifecycle and per-tool grants.
- The MCP execution broker handles one-time review challenges and privacy-preserving execution receipts.
- Nexus remains responsible for resource policy, agent coordination, workflow state, evidence, and recovery.

Upstream project: [HKUDS/CLI-Anything](https://github.com/HKUDS/CLI-Anything). CLI-Anything is a separate Apache-2.0 project. This bridge invokes installed harness executables; it does not vendor or copy their implementation.

## What this integration does and does not do

It does:

- expose a host-selected subset of installed CLI-Anything commands;
- validate tool inputs against a restricted JSON Schema subset;
- build argv from host-owned templates rather than accepting arbitrary command strings;
- invoke a fixed absolute executable with `shell: false`;
- use a fixed working directory per harness;
- bound execution time, argument size, and captured output;
- return text or parsed JSON results through MCP;
- reuse Nexus's existing per-tool grant and execution-broker approval flow.

It does not:

- install CLI-Anything or application harnesses automatically;
- scrape arbitrary `--help` output and turn every discovered command into an executable tool;
- allow a model to select an executable, working directory, environment, or arbitrary argv;
- provide an operating-system sandbox;
- make an unsafe or untrusted harness safe merely by wrapping it.

Install and review CLI-Anything harnesses using the upstream project's documented CLI-Hub workflow. Then configure only the operations that Nexus should expose.

## Configuration

Create a local JSON file. Keep it outside the repository if it contains machine-specific paths. Do not commit credentials or private project data.

The manifest schema is `nexus.cli-anything-bridge.v1`:

```json
{
  "schema": "nexus.cli-anything-bridge.v1",
  "harnesses": [
    {
      "id": "blender",
      "name": "Blender",
      "executable": "/absolute/path/to/cli-anything-blender",
      "cwd": "/absolute/path/to/approved-project",
      "argsPrefix": [],
      "envPassthrough": [],
      "operations": [
        {
          "name": "blender_project_info",
          "description": "Read metadata from a Blender project.",
          "inputSchema": {
            "type": "object",
            "properties": {
              "project": {
                "type": "string",
                "minLength": 1,
                "maxLength": 1024
              }
            },
            "required": ["project"],
            "additionalProperties": false
          },
          "argv": [
            "project",
            "info",
            { "flag": "--file", "input": "project" }
          ],
          "outputFormat": "json",
          "timeoutMs": 60000,
          "maxOutputBytes": 400000
        }
      ]
    }
  ]
}
```

The command and flag names above are an illustrative mapping. Confirm the actual subcommands and options using the installed harness's own help output before adding them to the manifest.

### Manifest rules

- `executable` and `cwd` must be absolute paths.
- Each MCP tool name must be globally unique and use letters, numbers, dots, underscores, or hyphens.
- Every operation declares an object `inputSchema`. Additional properties are denied.
- Supported schema types are `object`, `array`, `string`, `number`, `integer`, and `boolean`, with basic enum, length, range, pattern, and item constraints.
- `argv` is an array of fixed strings and input mappings:
  - `"render"` adds a fixed argument.
  - `{ "input": "scene" }` adds the validated value as a positional argument.
  - `{ "flag": "--output", "input": "output" }` adds the flag and its value as separate argv entries.
  - `{ "flag": "--format", "input": "format", "style": "equals" }` emits `--format=value`.
  - A boolean mapped to a flag emits the flag only when true. An array repeats the mapping for each item.
- No shell interpolation occurs. A value containing shell metacharacters remains one argv value, not shell syntax.
- `timeoutMs` is bounded to 120 seconds, and `maxOutputBytes` is bounded to 400 KB so responses fit the current MCP transport limits. Configure the MCP manager timeout to be at least as long as the largest operation timeout.
- `envPassthrough` explicitly names environment variables that may be forwarded from the bridge process to the child. The base environment is restricted to common runtime variables. Avoid forwarding secrets unless the harness genuinely requires them.

## Start the bridge through Nexus MCP

The bridge entrypoint is `bin/nexus-cli-anything-bridge.mjs`. Register it as a stdio MCP server using the same Node executable that runs Navel Gazer:

```js
import { createMcpManager } from '../src/mcp-manager.mjs';
import { createMcpExecutionBroker } from '../src/mcp-execution-broker.mjs';

const manager = await createMcpManager({
  path: '/absolute/path/to/nexus-mcp-registry.json',
  timeoutMs: 120000
});

const server = await manager.add({
  id: 'cli-anything',
  name: 'CLI-Anything Bridge',
  command: process.execPath,
  args: [
    '/absolute/path/to/Navel-Gazer/bin/nexus-cli-anything-bridge.mjs',
    '--config',
    '/absolute/path/to/cli-anything-manifest.json'
  ]
});

// Registration does not launch the process. Connect explicitly.
const connected = await manager.connect(server.id);

// Review the discovered operations in the host UI.
// Grant only the exact operations the user has approved.
await manager.setToolGrant(server.id, 'blender_project_info', true);

const broker = await createMcpExecutionBroker({
  manager,
  auditPath: '/absolute/path/to/nexus-mcp-audit.json'
});

const proposal = await broker.prepare({
  serverId: server.id,
  toolName: 'blender_project_info',
  arguments: { project: '/absolute/path/to/approved-project/scene.blend' }
});

// The host UI must display the operation and arguments.
// Call execute only from the explicit user-confirmation action.
const result = await broker.execute({ challengeId: proposal.challengeId });
```

The example's final `execute` call belongs behind a real host confirmation control. Do not expose it as a model-callable approval tool or interpret model-generated text as user approval.

## Trust and safety boundary

The bridge uses a fixed executable path, fixed working directory, explicit argv templates, `shell: false`, a bounded timeout, and bounded output. Nexus's MCP manager still requires an explicit per-tool grant, and the broker rechecks that grant when executing a reviewed one-time challenge.

This is not an OS sandbox. The harness process runs with the operating-system privileges of the user running Navel Gazer and may access resources available to that user. A fixed working directory is not a filesystem security boundary. Only connect harnesses and application builds that have been reviewed and are trusted. Use an OS-level sandbox or dedicated low-privilege account before exposing untrusted executables or sensitive workspaces.

Tool output is untrusted application data. Validate generated files and media independently before promoting them into accepted project state. A successful process exit is not proof that a render, export, or other artifact is correct.

The current bridge is a synchronous MCP operation with a maximum 120-second request window. Long renders and exports need a later asynchronous job/receipt interface rather than increasing the timeout without bound.

## Validation

Run the repository test suite:

```sh
npm test
node --check src/cli-anything-bridge.mjs
node --check bin/nexus-cli-anything-bridge.mjs
```

The bridge tests cover manifest validation, schema enforcement, fixed executable invocation, shell-disabled argv handling, JSON/text results, process errors, timeouts, output limits, and the MCP request lifecycle.
