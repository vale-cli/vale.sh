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

It reads the [`.vale.ini`](../topics/.vale.ini.md) found from the directory it is started in and that configuration's [`StylesPath`](../keys/stylespath.md). There is no account, and files outside the project are refused.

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
| `audit_style` | Correctness and performance defects no compile step catches, what each rule costs to run, and what a newer Vale would do for the style |

## What it reads and writes

Every tool but one only reads: the project directory and its `StylesPath`. The server never edits a rule or a document. It returns what it found, and the assistant makes the change with its own tools.

`sync` is the exception. It runs `vale sync`, so it downloads the packages your configuration names and writes them to the `StylesPath`. [Security and privacy](../topics/security.md#the-network) lists what it downloads and from where.

## Common problems

### A rule passes its examples and still misfires

Examples check a rule against the cases its author thought of. `stress_rule` builds inputs from the rule's own tokens instead: each one inside a longer word, in a code span, in a URL, and for digit patterns in version numbers, times, and list markers. A probe that fires is a candidate, not a verdict, since some rules mean to match inside words.

### An edit to a rule quietly drops alerts

`diff_rule` runs the rule as it is on disk and the version you are about to save over the same documents, and lists what the change adds and removes per file. It also says whether those documents exercise the part you changed. A no-change result over documents that never touch the edit proves nothing, and the tool says so.

### Linting got slower and no rule changed

`audit_style` prices a style before any text is read. It reports what the style costs to compile, which is paid on every run whether or not a rule ever fires. On a short document that is most of the wall clock. Give it a sample document and it also times each rule over it, slowest first.

### A style was written for an older Vale

`audit_style` also reads a style for work Vale has since taken over. Each finding names the replacement, links to its documentation, and gives the release it arrived in as `since`:

* A script that splits the scope into lines, strips comments, or finds front matter, sentences, or headings itself.
* A script that measures line length or reads list numbers, which a [`metric`](../checks/metric.md) rule now does from a block's [layout](../topics/markup.md#layout).
* Scripts that repeat each other, which a module holds once.
* A script that spends time it no longer has to: tables and functions rebuilt on every block that `setup` builds once, patterns compiled again inside two loops that [`vale.regex`](../checks/script.md#regular-expressions) compiles once, and several rules splitting the same block that `vale.keep` splits once.
* A template that counts its own alerts.
* Rules with no [test case](../topics/testing.md).

For a package, it reads `meta.json` as well. It reports a `vale_version` below what the rules use, and a package that names no earlier releases, since that is what lets an older Vale [keep a release that works for it](../keys/packages.md#the-version-vale-supports) when the floor goes up.

Against a declared `vale_version`, a finding whose fix needs a newer Vale carries `raisesFloor`, and the answer's `vale` counts the two kinds as `withinFloor` and `raiseFloor`. Make the first kind freely. The second raises the floor for everyone who installs the package.

An upgrade is read from a rule's source, so check each one against what the rule does. Pass `checks: ["upgrade"]` for these findings alone. They require Vale v3.32.0 or later.

The same audit runs from the command line and in the browser:

```console
$ vale audit --checks=upgrade styles
```

`vale audit` takes a style, a package, or nothing for the `StylesPath`. It exits 0 whatever it finds, and `--output=JSON` prints the findings for a script to read. With `--sample`, it also times each rule over a document, as the tool's `sample` does, and a finding about time then says what its rules cost there:

```console
$ vale audit --checks=performance --sample docs/index.md styles
```

To see what a change bought, give the style as it was with `--baseline`. Each rule the two share is listed with its time before and after, and whether its alerts are the same:

```console
$ git worktree add ../before HEAD~1
$ vale audit --sample docs/index.md --baseline ../before/styles styles

     37.12 ms ->    15.16 ms  same alerts   House.Wordy

  76.5 ms -> 53.3 ms to lint the sample.
```

`diff_rule` gives an agent the same check one rule at a time: `beforeMs` and `afterMs` beside the alerts a change adds and removes. That makes the audit something an agent can act on. Connect the server, then give the agent its instructions:

```
Audit the Vale style House with Vale's audit_style tool and fix what it
finds, one rule at a time.

For each finding:
1. Read the rule, and the documentation the finding links to.
2. Rewrite the rule as the finding's fix describes.
3. Call diff_rule with the rule on disk as old_path, your version as
   new_rule, and our documentation as the corpus. Keep the change only if
   it adds no alerts and removes none.
4. Save it, and run `vale test`.

Make the fixes that fit the style's declared vale_version first. Before a
finding marked raisesFloor, stop and ask me.
If a rule doesn't do what its finding says, leave it and tell me.
```

The [audit page](https://vale.sh/tools/style-audit) writes this for a style it has audited, with the findings listed.

The answer's `vale.byVersion` counts the fixes each release of Vale offers the style and the rules they bear on, newest first.

A style's own CI can run it against each new Vale to learn what that release added. In the browser, [vale.sh/tools/style-audit](https://vale.sh/tools/style-audit) audits a package from the library or a folder of your own, and times it over a sample you paste.

## See also

* [Agents](agents.md): skills and hooks that put Vale in an assistant's loop
* [Styles](../topics/styles.md): what a rule is, and the twelve check types
* [Scopes](../topics/scopes.md): where a rule runs
