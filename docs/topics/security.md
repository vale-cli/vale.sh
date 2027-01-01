# Security and privacy

What Vale reads, sends, writes, and runs.

Vale is a program on your machine. It lints your files there, and the text it checks isn't sent anywhere. Vale has no telemetry: it doesn't report usage, errors, or anything else about a run.

## [Your text](security.md#your-text)

Linting is local. `vale` reads files from disk or text from standard input, as does its [MCP server](../guides/mcp.md), and writes alerts to standard output. Neither makes a network request while linting. Editors that use [`vale-ls`](../guides/lsp.md) lint with the same `vale` binary.

The [WebAssembly](wasm.md) build runs in the browser or Node process that loads it, and the text stays there. The [browser extension](https://vale.sh/privacy/extension) has its own privacy policy.

When an assistant calls Vale's MCP server, the alerts go back to that assistant, and from there to its model's provider. That is the assistant's doing, not Vale's. [AI review](../guides/ai-review.md) compares the two.

## [The network](security.md#the-network)

Vale uses the network only to download something you asked for. Each download happens in [`vale sync`](cli.md), or in a command that runs it:

| What | From |
| :--- | :--- |
| The [package library](../keys/packages.md), to look up a package by name | `raw.githubusercontent.com/vale-cli/packages` |
| The [packages](../keys/packages.md) a configuration lists | The URL given for each, or the release the library names |
| A package's release feed, when the latest release needs a newer Vale | The package's GitHub releases |
| A [language model](../keys/lang.md#models), for each language other than English that the configuration names | The release of [prose](https://github.com/jdkato/prose) the binary was built with |
| The [grammars](../keys/grammars.md) for linting code | The GitHub release of the running Vale |

English's models are built into Vale, and so is support for every [format](markup.md) but XML, DITA, and Typst. A project with no `Packages`, other languages, or code to lint never needs the network.

Downloads go through the `HTTPS_PROXY` and `HTTP_PROXY` your environment sets. A download that goes 30 seconds without receiving a byte is stopped.

`vale-ls` runs `vale sync` when `syncOnStartup` is on, and downloads Vale itself when `installVale` is on. Both are off unless the editor's client turns them on. The MCP server's `sync` tool runs `vale sync`, and its other tools don't use the network.

### [Offline and air-gapped machines](security.md#offline-and-air-gapped-machines)

Each download can come from a place you control:

* **Packages.** `Packages` takes a path to a directory or a `.zip` file as well as a URL.
* **Models.** `VALE_MODELS_URL` names a mirror, or a directory holding one `<lang>.zip` archive per language.
* **Grammars.** `VALE_GRAMMARS_URL` does the same for grammar archives.

Run `vale sync` once where there is a network, and copy the [`StylesPath`](../keys/stylespath.md) it fills. Linting reads only what's there.

## [Packages](security.md#packages)

A package is a `.zip` archive of styles, vocabularies, and configuration. `vale sync` unpacks it into your `StylesPath`, and stops on an archive whose files would land outside it.

* Sync fetches and unpacks the packages in a temporary folder first. If one fails, your `StylesPath` stays as it was.
* A package's name can't be a path, and a style can't take the place of the `config` folder.
* An archive can be 2 GiB to download and 10 GiB unpacked. Packages that list other packages can nest ten deep.

A release URL specifies a version, but the archive behind it can be replaced. To install only the archive you checked, [pin it to its SHA-256 digest](../keys/packages.md#pinning-a-version):

```ini
Packages = https://github.com/jdkato/voices/releases/download/v0.2.0/Voices.zip#sha256:3d03b911727a502c5a6c1e9ea5c040ebe115cde0f6f99176d116fd6893080ba9
```

`vale sync` hashes the archive before unpacking it, and installs nothing from an archive whose digest differs.

## [Rules and scripts](security.md#rules-and-scripts)

Most rules are YAML that gives a check a pattern or a list. Vale reads them as data. A [pattern](styles.md#time-limit) is given two seconds for each search of a block, and a rule whose pattern takes longer is skipped for that file, with a warning that names it. A rule's [`params`](styles.md#parameters) can write at most 8 MiB into it, and a pattern's groups can nest 1,000 deep.

A [`script`](../checks/script.md) rule is a program, and it runs in a sandbox:

* It can import Tengo's `text`, `fmt`, and `math` modules and Vale's `vale` module. Tengo's `os` module isn't available, and no module a script imports has access to files, the network, or other programs.
* It can import the modules of its own style and those in `<StylesPath>/config/scripts`. A module is named by its place under the styles path, and a name with `..` or an absolute path is refused.
* It sees the text of the block it's run on and what Vale parsed from the same file.
* It's given two seconds on each block, unless the rule sets `timeout`, and a regular expression it searches with is held to the same time. A script that takes longer is skipped for that file, with a warning that names it.
* Its source, or a module it imports, can be 16 MiB. Building a string past 64 MiB, or an array past 8 million items, stops the script with an error.

An [action](actions.md) script can import only `text`, `fmt`, and `math`, and is given two seconds for each match. A rule from a package you didn't write can report alerts and suggest fixes, but it can't write to a file or run a command.

A skipped rule doesn't change the exit code. Where a rule has to run, as in a check on pull requests, [`--no-skip`](cli.md#options) makes the skip an error.

[Grammars](../keys/grammars.md) are WebAssembly. Vale runs them in [wazero](https://wazero.io), with no access to files, the network, or the environment. A grammar has no time limit, so install one only from a source you trust.

## [Programs Vale runs](security.md#programs-vale-runs)

Vale reads most formats itself. A few are converted by a program it finds on your `$PATH`:

| Format | Program |
| :--- | :--- |
| [XML](../formats/xml.md), with the [`Transform`](../keys/transform.md) stylesheet | `xsltproc`, with `--nonet`, `--nowrite`, and `--nomkdir` |
| [DITA](../formats/dita.md) | `dita`, the DITA Open Toolkit |
| [Typst](../formats/typst.md) | `typst2vast` |

Vale runs a program only for a file in its format, and with the file's text as input. An XML document is read with the declarations written in it: Vale doesn't open a DTD or an entity file that its `<!DOCTYPE>` names. A configuration can't name another program to run. `xsltproc` is given a minute for a file, and `dita` five minutes for a topic. `typst2vast` has no time limit.

## [What Vale writes](security.md#what-vale-writes)

Linting writes nothing to your project. Vale writes files in these places:

* `vale sync` writes into your `StylesPath`, and removes the files an earlier sync installed that are no longer part of a package you list.
* `--cache` keeps results in `VALE_CACHE_DIR`, or in your user cache folder. Results unread for a month are removed.
* Grammars are compiled the first time a machine runs them and kept in `vale/grammars` under your user cache folder.
* `vale fix --apply` writes fixes into the files you name.

The [MCP server](../guides/mcp.md#what-it-reads-and-writes) reads only the project's files and its `StylesPath`, and writes only through its `sync` tool.

## [Documents](security.md#documents)

A document is data. Linting one reports on it and does nothing else: a document can't make Vale read another file or use the network. It starts one program at most, its format's converter. An `include` in AsciiDoc or reStructuredText isn't followed.

Text from a document is printed with its control characters written out, as `\x1b` is for an escape, so a terminal or a build log shows them and doesn't act on them. JSON output has the text as it is.

Vale follows symbolic links. A link in a project is linted as the file it leads to, and `vale fix --apply` writes to that file.

## [Linting an untrusted project](security.md#linting-an-untrusted-project)

Vale reads the [`.vale.ini`](.vale.ini.md) it finds, and a project's configuration sets what `vale sync` downloads and which rules run. Its scripts run in the [sandbox](security.md#rules-and-scripts), and its rules and scripts stop at their [time limits](security.md#rules-and-scripts). Its `Transform` stylesheet runs in `xsltproc` without network access or writes.

Before you run `vale sync` in a project you didn't write, read its `Packages`. To lint with your own configuration instead, pass `--config`.

A configuration also chooses the files Vale reads. Its `StylesPath`, dictionaries, and stylesheet are allowed anywhere on the machine. Review a change to one as you would a change to a build script. To keep links out of a checkout, clone it with `git clone -c core.symlinks=false`, which checks them out as plain files.

## [Reporting a vulnerability](security.md#reporting-a-vulnerability)

Report it privately with [Report a vulnerability](https://github.com/vale-cli/vale/security/advisories/new) on the repository's Security tab, not in a public issue. Security fixes are made in the latest release. The repository's [security policy](https://github.com/vale-cli/vale/security/policy) has the details.
