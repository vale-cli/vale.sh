---
title: 'Linting data, not just documents'
description: 'A tutorial on Views: lint the prose inside YAML, JSON, TOML, and notebook files, with each alert reported at its exact location.'
date: '2026-12-26'
release: 'v3.33.2'
draft: false
tags: ['releases', 'tutorials', 'formats']
motif: 'data'
imageAlt: 'A workflow file with only its job and step names highlighted, each carrying an alert at its exact location.'
---

A significant amount of the text that a project's users read isn't stored in a document at all: it's a value in a structured file (YAML, JSON, or TOML), surrounded by keys and configuration settings that were never intended to be read as prose.

The problem is that a linter has no way of knowing which values are human-readable prose and which are machine-readable settings. In order to gain a better understanding of how Vale addresses this problem, we're going to look at an example: the names in a GitHub Actions workflow, which appear on every pull request.

```yaml
name: CI
on: [push]

jobs:
  test:
    name: run the tests
    runs-on: ubuntu-latest
    steps:
      - name: Check out the the code
        uses: actions/checkout@v5

      - name: setup Go
        uses: actions/setup-go@v6
        with:
          go-version-file: go.mod

      - name: Run the tests
        run: go test ./...
```

As you can see above, the only parts we're really interested in are the `name` keys (everything else is a configuration setting, a version number, or a command).

We'd also like to enforce a requirement of our own, which is that every name starts with a capital letter. The following rule uses the `capitalization` extension point to do exactly that:

```yaml
extends: capitalization
message: "Start '%s' with a capital letter."
level: error
scope: name
match: $sentence
```

The rule is limited to a scope called `name`, and an ordinary YAML file doesn't provide one. When we run Vale on the workflow with this rule and the built-in `Vale` style, we get a single error:

```text
 .github/workflows/ci.yml
 9:25  error  'the' is repeated!  Vale.Repetition

✖ 1 error, 0 warnings and 0 suggestions in 1 file.
```

The repeated word is reported, but our capitalization rule has nothing to run on because the file has no `name` scope. This is where [**Views**](https://docs.vale.sh/topics/views) come into play.

## Writing a View

A _View_ is a small YAML file that tells Vale which parts of a structured file to lint. It consists of an engine and a list of scopes, and each scope has an `expr` (an expression) that selects the values we're interested in:

```yaml
engine: dasel
scopes:
  - name: name
    expr: search(has("name")).map(name)
```

The `dasel` engine reads JSON, YAML, and TOML files, and each `expr` is a [Dasel](https://github.com/TomWright/dasel) selector over the parsed file. The selector above searches the entire document for every object that has a `name` key, regardless of how deeply it's nested, and selects the associated value.

Views are stored in `<StylesPath>/config/views`, so we'll save this one as `Workflow.yml`. We then reference it in our `.vale.ini` configuration file by adding a `View` line to the section that matches our workflows:

```ini
StylesPath = styles
MinAlertLevel = suggestion

[.github/workflows/*.yml]
BasedOnStyles = Vale, House
View = Workflow
```

When we run Vale with this configuration, we get three errors:

```text
 .github/workflows/ci.yml
 6:11   error  Start 'run the tests' with a capital letter.  House.Names
 9:25   error  'the' is repeated!                            Vale.Repetition
 12:15  error  Start 'setup Go' with a capital letter.       House.Names

✖ 3 errors, 0 warnings and 0 suggestions in 1 file.
```

There are two differences from the previous output. The first is that each selected string is linted as its own value, and every alert is reported at the original line and column of that value in the file.

The second is that Vale no longer reads the keys, or any value that the View doesn't select. This means that the commands under `run` can contain whatever they need to without generating alerts.

## The same pattern, in other files

A workflow is only one example of a structured file. The remaining sections cover four other formats that open-source projects currently lint with Views, and in each case the View is the only part of the configuration that changes.

### A changelog

Some projects maintain their changelog as structured data (one entry per release note) and generate the published page from it:

```toml
[[entry]]
version = "1.4.0"
kind = "fix"
body = "Exports no longer fail when when a report is empty."
```

We're only interested in the `body` of each entry and, since those bodies are written in Markdown, we can specify that with a `type`:

```yaml
engine: dasel
scopes:
  - name: entry
    expr: entry.all().body
    type: md
```

A `type` tells Vale to read each value as markup rather than plain text, which means that code spans and links inside an entry are handled exactly as they would be in an ordinary Markdown file:

```text
changes.toml:4:32:Vale.Repetition:'when' is repeated!
```

### A conversation

Teams that build conversational products often store example conversations in JSON files, where the user's side is recorded as it was typed and the other side is theirs to edit:

```json
{
  "messages": [
    { "role": "user", "content": "how do i lint yaml" },
    { "role": "assistant", "content": "You can can use a View." }
  ]
}
```

A selector can filter values in addition to selecting them, so we keep the messages with the appropriate role and select their `content`:

```yaml
engine: dasel
scopes:
  - name: reply
    expr: messages.all().filter(equal(role,assistant)).content
    type: md
```

The user's message is ignored (lowercase and all), while the reply is linted at its original location:

```text
chat.json:4:44:Vale.Repetition:'can' is repeated!
```

### A notebook

A Jupyter notebook is also a JSON file, but it represents the source of each cell as a list of individual lines rather than a single string:

```json
{
  "cells": [
    {
      "cell_type": "markdown",
      "source": [
        "# Loading the data\n",
        "\n",
        "We read the the file with `read_csv`.\n"
      ]
    },
    {
      "cell_type": "code",
      "source": [
        "df = pd.read_csv('the the.csv')\n"
      ]
    }
  ],
  "nbformat": 4
}
```

A View discards a list of strings unless the scope has a `join`, which is the separator that the list is joined with in order to produce one value. The lines of a cell already end in a line break, so we join them with an empty separator:

```yaml
engine: dasel
scopes:
  - name: cell
    expr: cells.all().filter(equal(cell_type,markdown)).source
    join: ""
    type: md
```

The Markdown cell is now a single value, positioned at its first line, while the filter excludes the code cell (and the repetition inside it):

```text
intro.ipynb:8:18:Vale.Repetition:'the' is repeated!
```

### Keys that aren't always there

The final example is a file whose keys are optional, such as a product requirement that may or may not include a list of exceptions:

```yaml
title: Export a report
rules:
  - rule: The the export finishes in ten seconds.
    reason: People wait for it.
exceptions:
  - A report over 1 GB.
```

A View can have multiple scopes, and a `?` after a key tells the selector that the key is optional (without it, a missing key is reported as a configuration error):

```yaml
engine: dasel
scopes:
  - name: title
    expr: title
  - name: rule
    expr: property(rules?).all().rule
  - name: exception
    expr: property(exceptions?).all()
```

We can now apply the same View to every requirement in our repository, including the ones that consist of nothing more than a title:

```text
spec.yml:3:11:Vale.Repetition:'the' is repeated!
```

Since each scope has a name, we can also write rules that are limited to a particular one. A rule with `scope: rule`, for instance, runs on the individual rules and leaves the titles and exceptions to the remainder of our styles.

When every string in a file is prose (a file of translations for an application's interface, for example), we don't need to reference any specific keys. A single scope with `expr: search(true)` selects every string, regardless of how deeply it's nested.

## Conclusion

Views allow us to treat a structured file the same way we treat a document: we describe where the prose is, and Vale lints it at its original location using the styles and configuration we already have.

See the [documentation](https://docs.vale.sh/topics/views) for the full picture, which includes the engines for source code and for semi-structured text formats. If you have any questions or run into any issues, feel free to open an issue at the [Vale repository](https://github.com/vale-cli/vale).
