# CLI

Learn how the `vale` command reads its input, finds its configuration, and reports.

## [Input](cli.md#input)

`vale` takes files, directories, or nothing:

```sh
vale README.md docs/          # named files and directories, recursively
cat draft.md | vale --ext=.md # standard input
vale "Some text to check."    # a string that is not a path
```

A directory is walked for every file its configuration has a section for, narrowed by `--glob` when one is given. See [Globbing](../guides/globbing.md). Input on stdin is read as plain text unless `--ext` names a format, or `--path` names the file it came from, which also puts it under that path's configuration section. A single argument that isn't a file or a directory is linted as text, unless it looks like a path or a command. One word with a `/` or a file extension, such as `READNE.md`, is reported as a file that doesn't exist, and one written as a command is, in lowercase letters and hyphens, is reported as an unknown command. To lint such a word, pipe it in. `vale -` reads stdin.

With no input and nothing on stdin, `vale` prints a short introduction and an example configuration.

## [Configuration](cli.md#configuration)

A run needs a configuration file, found in this order:

1. The file named by `--config`.
2. The file named by `VALE_CONFIG_PATH`.
3. The first of `.vale.ini`, `_vale.ini`, `vale.ini`, `.vale`, or `_vale` found in the working directory or any directory above it, then in the home directory.

Whichever one is found, the user-level configuration in the operating system's config directory is read too, underneath it, so preferences that apply across projects live in one place and a project's own settings win. `vale ls-dirs` prints where that is, and `--no-global` leaves it out of a run.

The environment variables `ls-vars` reports are all Vale reads:

| Variable             | Description                                                                                                                          |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `VALE_CONFIG_PATH`   | A configuration file to use instead of searching for one.                                                                            |
| `VALE_STYLES_PATH`   | The default [`StylesPath`](../keys/stylespath.md), used when no configuration file sets one.                                         |
| `VALE_MODELS_URL`    | Where `sync` downloads [language models](../keys/lang.md) from: a URL or a directory that contains one archive per language.       |
| `VALE_GRAMMARS_URL`  | Where `sync` downloads [grammars](../keys/grammars.md) from: a URL or a directory that contains one archive per grammar.             |
| `VALE_GRAMMARS_PATH` | A directory of grammar modules, read when the `StylesPath` has none.                                                                 |
| `VALE_CACHE_DIR`     | Where [`--cache`](cli.md#options) keeps its results, in place of the user's cache folder.                                            |

## [Commands](cli.md#commands)

| Name         | Description                                                                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sync`       | <p>Install every entry in the configuration's <a href="../keys/packages.md"><code>Packages</code></a> key into the <code>StylesPath</code>, then the models for the languages its <a href="../keys/lang.md"><code>Lang</code></a> keys name and the grammars its <a href="../keys/grammars.md"><code>Grammars</code></a> key names. Run it after changing any of them, and in CI before linting.<br><code>$ vale sync</code></p> |
| `test`       | <p>Run the test cases kept beside your rules, and report the ones that failed. See <a href="testing.md">Testing</a>.<br><code>$ vale test styles</code></p>                                                                          |
| `audit`      | <p>Audit a style or a package without linting anything: rules that don't match what they mean to, what the style costs to run, and the work in it that Vale has since taken over. Reads the <code>StylesPath</code> when no path is given. See <a href="../guides/mcp.md#a-style-was-written-for-an-older-vale">keeping a style up with Vale</a>. Requires Vale v3.32.0 or later.<br><code>$ vale audit --checks=upgrade styles</code></p> |
| `ls-config`  | <p>Resolve the configuration the way a lint run would, every source in order, and print the result as JSON. The fastest way to see which styles and rules a directory has in scope.<br><code>$ vale ls-config</code></p>             |
| `ls-metrics` | <p>Print the counts Vale computed while reading a file, as JSON: words, sentences, paragraphs, and the elements of its markup. Several files, or a directory, print an object keyed by file. <code>--glob</code> chooses a directory's files. See <a href="../checks/metric.md">metric</a>.<br><code>$ vale ls-metrics README.md docs/</code></p> |
| `ls-dirs`    | <p>Print where Vale looks for the default <code>StylesPath</code> and the user-level configuration, and whether each is there.<br><code>$ vale ls-dirs</code></p>                                        |
| `ls-vars`    | <p>Print the environment variables Vale reads, what each does, and its current value.<br><code>$ vale ls-vars</code></p>                                                                                                             |
| `completion` | <p>Print a completion script for bash, zsh, fish, or PowerShell. See <a href="cli.md#shell-completion">Shell completion</a>.<br><code>$ vale completion zsh</code></p> |
| `help`       | <p>Print the listing of options and commands, or one command's own help.<br><code>$ vale help sync</code></p>                                                                                                                        |

`ls-config`, `ls-dirs`, and `ls-vars` print JSON instead of a table under `--output=JSON`. The tables look like this on macOS:

```console
$ vale ls-dirs
Asset      | Default Location                                     | Found
StylesPath | /Users/me/Library/Application Support/vale/styles    | ✓
.vale.ini  | /Users/me/Library/Application Support/vale/.vale.ini | ✗

$ vale ls-vars
Variable         | Description                                                         | Value
VALE_CONFIG_PATH   | Override the default search process by specifying a .vale.ini file.                                              | ✗
VALE_STYLES_PATH   | Specify the location of the default StylesPath.                                                                  | ✗
VALE_MODELS_URL    | Where `vale sync` downloads language models from: a URL or a directory holding one archive per language.        | ✗
VALE_GRAMMARS_URL  | Where `vale sync` downloads grammars from: a URL or a directory holding one archive per grammar.                 | ✗
VALE_GRAMMARS_PATH | A directory of tree-sitter grammar modules, read when the StylesPath has none.                                   | ✗
VALE_CACHE_DIR     | Where `--cache` keeps its results, in place of the user's cache folder.                                          | ✗
```

## [Shell completion](cli.md#shell-completion)

`vale completion <shell>` prints a script that completes Vale's commands and options, the values of `--output` and `--minAlertLevel`, and file paths everywhere else. Load it from your shell's startup file:

| Shell      | Line to add                                                            |
| ---------- | ---------------------------------------------------------------------- |
| bash       | `eval "$(vale completion bash)"`                                       |
| zsh        | `source <(vale completion zsh)`                                        |
| fish       | `vale completion fish \| source`                                       |
| PowerShell | `vale completion powershell \| Out-String \| Invoke-Expression`        |

In zsh, the line goes after `compinit`. The script is generated from the installed Vale, so it lists that version's commands and options.

## [Options](cli.md#options)

| Name               | Description                                                                                                                                                                                                                                                      |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--config`         | <p>The configuration file to use. With it set, Vale skips its usual search.<br><code>$ vale --config='path/to/.vale.ini' README.md</code></p>                                                                                                                                |
| `--output`         | <p>The report format: <code>CLI</code>, <code>line</code>, <code>JSON</code>, or the path of a template. See <a href="cli.md#output">Output</a>.<br><code>$ vale --output=JSON README.md</code></p>                                                              |
| `--minAlertLevel`  | <p>The lowest level to report: <code>suggestion</code>, <code>warning</code>, or <code>error</code>. Overrides the configuration's <a href="../keys/minalertlevel.md"><code>MinAlertLevel</code></a>.<br><code>$ vale --minAlertLevel=error README.md</code></p> |
| `--glob`           | <p>A pattern the files under a directory must match. See <a href="../guides/globbing.md">Globbing</a>.<br><code>$ vale --glob='\*.md' docs/</code></p>                                                                                                           |
| `--filter`         | <p>An expression choosing which rules run. See <a href="filters.md">Filters</a>.<br><code>$ vale --filter='.Level == "error"' README.md</code></p>                                                                                                               |
| `--ext`            | <p>The format to read stdin as, by file extension.<br><code>$ echo "_This_ is Markdown" &#124; vale --ext=.md</code></p>                                                                                                                                         |
| `--path`           | <p>The file stdin stands for, so its configuration section and format apply and its path appears in the report.<br><code>$ cat draft.md &#124; vale --path=docs/draft.md</code></p>                                                                              |
| `--ignore-syntax`  | <p>Read every file as plain text, line by line, with no markup parsing.<br><code>$ vale --ignore-syntax README.md</code></p>                                                                                                                                     |
| `--cache`          | <p>Keep each file's alerts and lint only the files that changed since. The results are kept in the user's cache folder, or in <code>VALE_CACHE_DIR</code>, and a change to the binary, the configuration, a style, or a <code>VALE_</code> variable starts them over. Results unread for a month are removed.<br><code>$ vale --cache docs/</code></p> |
| `--no-exit`        | <p>Exit 0 even when errors were found.<br><code>$ vale --no-exit README.md</code></p>                                                                                                                                                                            |
| `--no-skip`        | <p>Fail where Vale would carry on without part of what the configuration asks for: a package's rule that this Vale can't compile, a rule that runs out of time on a file, a setting for a rule that doesn't exist, an option Vale doesn't know, a key written twice in a rule, front matter that can't be read, a package that hasn't been synced, a grammar that isn't installed, or a language with no spelling dictionary. The exit code is <code>2</code>. Requires Vale v3.33.0 or later.<br><code>$ vale --no-skip docs/</code></p> |
| `--no-wrap`        | <p>Do not wrap long messages in the <code>CLI</code> format.<br><code>$ vale --no-wrap README.md</code></p>                                                                                                                                                      |
| `--no-color`       | <p>Do not color the <code>CLI</code> format. Color is already off when the output isn't a terminal or <code>NO_COLOR</code> is set, and <code>FORCE_COLOR=1</code> keeps it on in a log.<br><code>$ vale --no-color README.md</code></p>                                                                                                                                                                     |
| `--no-global`      | <p>Do not read the user-level configuration.<br><code>$ vale --no-global README.md</code></p>                                                                                                                                                                    |
| `--plain-progress` | <p>Log each step of a long operation instead of redrawing a progress bar, for CI logs that keep every frame.<br><code>$ vale sync --plain-progress</code></p>                                                                                                    |
| `--if-needed`      | <p>With <code>vale sync</code>, skip the sync while the packages, languages, grammars, and Vale version match the last sync's. See <a href="../integrations/pre-commit.md">pre-commit</a>.<br><code>$ vale sync --if-needed</code></p>                         |
| `--coverage`       | <p>With <code>vale test</code>, fail when a rule didn't produce an alert in any case. See <a href="testing.md#coverage">Coverage</a>.<br><code>$ vale test --coverage styles</code></p>                                                                                |
| `--checks`         | <p>With <code>vale audit</code>, the kinds of finding to report: <code>upgrade</code>, <code>correctness</code>, <code>performance</code>.<br><code>$ vale audit --checks=upgrade,correctness</code></p> |
| `--sample`         | <p>With <code>vale audit</code>, a document to time each rule over: what the style costs to compile, then the slowest rules on that document.<br><code>$ vale audit --sample docs/index.md</code></p> |
| `--baseline`       | <p>With <code>vale audit --sample</code>, an earlier copy of the style to compare with: each rule's time and alerts before and after.<br><code>$ vale audit --sample docs/index.md --baseline ../before/styles styles</code></p> |
| `--version`, `-v`  | <p>Print the version.<br><code>$ vale --version</code></p>                                                                                                                                                                                                       |
| `--help`, `-h`     | <p>Print the listing of options and commands. After a command, that command's help.<br><code>$ vale sync --help</code></p>                                                                                                                                       |

## [Output](cli.md#output)

`--output` chooses how alerts are reported. The built-in formats sort them by line and column within each file.

**`CLI`**, the default, is a colored table per file with a summary line, wrapped to the terminal's width unless `--no-wrap` says otherwise:

![Vale's default output for a README: a table with one row per alert giving the line and column, the level, the message, and the rule, then a summary line counting one error, two warnings, and no suggestions in one file.](../.gitbook/assets/cli-output.svg)

Each row is the line and column, the level, the message, and the rule that matched. The summary counts every alert at or above `MinAlertLevel`, and the exit code follows the errors.

**`line`** is one alert per line, in the format editors and scripts parse:

```console
$ vale --output=line README.md
README.md:3:17:write-good.Weasel:'very' is a weasel word!
README.md:3:37:write-good.Passive:'were fixed' may be passive voice. Use active voice if you can.
README.md:6:23:Vale.Spelling:Did you really mean 'detials'?
```

**`JSON`** is an object keyed by file path, each containing its alerts. An alert includes the rule, the level, the matched text, its line and span, the message, and any [action](actions.md) with what it resolves to:

```json
{
	"README.md": [
		{
			"Action": { "Name": "replace", "Params": ["use"] },
			"Suggestions": ["use"],
			"Span": [9, 15],
			"Check": "House.Terms",
			"Description": "",
			"Link": "",
			"Message": "Use 'use' instead of 'utilize'.",
			"Severity": "error",
			"Match": "utilize",
			"Line": 1
		}
	]
}
```

**A template** is any other value, either the path of a Go template or the name of one in the `StylesPath`'s `config/templates` directory. It's rendered with the same data. The [`Formats`](templates.md#formats-for-continuous-integration) package has templates for GitHub, GitLab, JUnit, reviewdog, and SARIF. See [Templates](templates.md).

Errors in Vale's own configuration are printed to standard error, and follow `--output` when the format supports them. For example, a rule that fails to load reports its file and line. With `--output=JSON`, an error is an object with `Code`, `Text`, `Path`, `Line`, and `Span`, and a `Context` naming what it's about, such as a flag or a path, when it has no position in a file.

![Vale reporting an E201 configuration error, showing the offending line of the rule file and the accepted values.](../.gitbook/assets/error.svg)

## [Error codes](cli.md#error-codes)

Every error has a code, which says what kind of problem it is. `--output=line` and `--output=JSON` carry it, so a script can tell them apart.

| Code   | Meaning |
| ------ | ------- |
| `E100` | Something failed while Vale ran that it didn't expect, such as a template that can't be rendered. |
| `E101` | A flag or an argument is wrong: an invalid `--glob` or `--filter`, or a path that doesn't exist. |
| `E102` | A document couldn't be read or parsed. Every other document is still linted. |
| `E103` | `vale sync` couldn't fetch or install a package, a model, or a grammar. |
| `E200` | The configuration is missing or can't be read, and there is no line to point at. |
| `E201` | A value in a configuration file, a rule, or a script is invalid. The error gives the file, the line, and the column. |
| `W101` | A warning. The run goes on, and the exit code doesn't change. |

Paths in an error are relative to the working directory when the file is inside it; JSON output keeps the full path. When several rules fail to load, each one is reported; JSON output carries the first.

## [Exit codes](cli.md#exit-codes)

| Code | Meaning                                                                                                            |
| ---- | ------------------------------------------------------------------------------------------------------------------ |
| `0`  | The run completed and didn't find any alerts at the `error` level. Warnings and suggestions do not change the code.        |
| `1`  | The run completed and found at least one `error`. `--no-exit` turns this into `0`, for a CI job that reports only. |
| `2`  | Vale itself could not run. Common causes are a missing configuration, a rule that failed to load, and an argument that is not a path. Or a document couldn't be read, such as one with broken front matter or a file or directory Vale has no permission to open: it's reported after the alerts, and every other document is still linted. A report that could not be written in full, to a full disk for example, also ends with this code. `--no-exit` doesn't change this code. |
