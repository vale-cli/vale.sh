# MCP

Give an AI assistant the Vale engine, so it can check its own work.

Models write plausible prose and plausible Vale YAML. A model has no way to check whether the prose passes your rules, whether a rule compiles, or whether its regex matches anything. You find out later, in CI.

Vale's MCP server fixes this. It exposes the engine as [Model Context Protocol](https://modelcontextprotocol.io) tools. An assistant can lint what it wrote with your configuration, and before saving a rule it can compile it, run it over sample text, and check the alerts it produces.

{% hint style="info" %}
The server is part of Vale, from 3.31.0: free, open source, and MIT licensed like the rest of it. It is experimental, so the tools and their arguments may change.
{% endhint %}

## Connecting

The server runs on your machine, in your project, over stdio:

```
vale mcp
```

It reads the `.vale.ini` found from the directory it is started in and that configuration's `StylesPath`. There is no account, and files outside the project are refused.

In Claude Code, from the project:

```
claude mcp add vale -- vale mcp
```

In Codex and Gemini CLI:

```
codex mcp add vale -- vale mcp
gemini mcp add vale vale mcp
```

In any other client, add it as a local server whose working directory is the project. Cursor reads this from `.cursor/mcp.json`, and VS Code from `.mcp.json` at the workspace root:

```json
{
  "mcpServers": {
    "vale": {
      "command": "vale",
      "args": ["mcp"]
    }
  }
}
```

`--config` and `--no-global` work as they do for a lint run.

Claude Code can run Vale on every edit with [hooks](agents.md#claude-code). In a client with no hooks, tell the assistant when to call the server, in `AGENTS.md` or wherever it reads its instructions:

```
After you write or edit prose, call Vale's lint_text tool with the file's
path and fix every error it reports. Never disable a rule to clear an alert.
```

## Tools

A tool that takes a rule takes it as YAML (`rule`) or as a file in the project (`path`). Paths are relative to the project.

### Lint

Check what the assistant wrote, with the rules your project already has.

| Tool | Purpose |
| --- | --- |
| `lint_text` | Lint text, or a file, with the project's own configuration |
| `list_rules` | The rules the configuration runs on a file, with their levels |
| `explain_rule` | What the rule an alert names is: its message, level, link, file, and YAML |
| `sync` | Run `vale sync`, installing the packages the configuration lists |

### Author

Start from something that compiles, then prove it does what you meant.

| Tool | Purpose |
| --- | --- |
| `scaffold_rule` | A valid starter rule for any of the twelve check types, with the path to save it at |
| `diagnose_rule` | Compile a rule and report the error, with its position |
| `test_rule` | Run a rule over inputs and check each should or shouldn't match |
| `stress_rule` | Build near-miss inputs from the rule's own tokens and report what it wrongly flags |

### Maintain

Editing a rule already in use is the risky edit.

| Tool | Purpose |
| --- | --- |
| `diff_rule` | Which alerts an edit adds and removes, over documents in your project |
| `audit_style` | Correctness and performance defects no compile step catches, and what each rule costs to run |

## What it reads and writes

Every tool but one only reads: the project directory and its `StylesPath`. The server never edits a rule or a document. It returns what it found, and the assistant makes the change with its own tools.

`sync` is the exception. It runs `vale sync`, so it downloads the packages your configuration names and writes them to the `StylesPath`.

## Common problems

### A rule passes its examples and still misfires

Examples check a rule against the cases its author thought of. `stress_rule` builds inputs from the rule's own tokens instead: each one inside a longer word, in a code span, in a URL, and for digit patterns in version numbers, times, and list markers. A probe that fires is a candidate, not a verdict, since some rules mean to match inside words.

### An edit to a rule quietly drops alerts

`diff_rule` runs the rule as it is on disk and the version you are about to save over the same documents, and lists what the change adds and removes per file. It also says whether those documents exercise the part you changed. A no-change result over documents that never touch the edit proves nothing, and the tool says so.

### Linting got slower and no rule changed

`audit_style` prices a style before any text is read. It reports what the style costs to compile, which is paid on every run whether or not a rule ever fires. On a short document that is most of the wall clock. Give it a sample document and it also times each rule over it, slowest first.

## See also

* [Agents](agents.md): skills and hooks that put Vale in an assistant's loop
* [Styles](../topics/styles.md): what a rule is, and the twelve check types
* [Scopes](../topics/scopes.md): where a rule runs
