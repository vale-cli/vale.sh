# Testing

Learn how to check that your rules still match where you think they do.

{% hint style="info" %}
Requires Vale v3.24.0 or later.
{% endhint %}

A rule is a small program, and a rule that doesn't match anything fails silently: it loads, runs, and reports success. `vale test` runs cases you keep beside your rules, each a short document and the alerts linting it must produce.

```console
$ vale test
 SUCCESS  2 files — 5 passed, 0 failed
```

## [Writing cases](testing.md#writing-cases)

Cases live in one of two places. A rule can include its own under `tests`:

```yaml
# styles/House/Hedging.yml
extends: existence
message: "Consider removing '%s'."
level: warning
ignorecase: true
tokens:
  - perhaps
  - it seems
tests:
  - name: flags a hedge
    input: Perhaps we should ship.
    want: |
      1:1:House.Hedging:Consider removing 'Perhaps'.
  - name: leaves code alone
    input: |
      Run `perhaps` first.
    want: ''
```

Or a file ending in `.test.yml` holds a list of them:

````yaml
# styles/House/Hedging.test.yml
- name: flags every hedge in a sentence
  about: Both tokens, so neither one can be dropped from the list unnoticed.
  rule: Hedging.yml
  input: Perhaps it seems fine.
  contains:
    - "'Perhaps'"
    - "'it seems'"

- name: reStructuredText
  rule: Hedging.yml
  format: rst
  input: |
    Perhaps
    =======
  contains: House.Hedging

- name: code is never prose
  about: Run through the project's .vale.ini, as a real document would be.
  input: |
    ```
    perhaps
    ```
  absent: House.Hedging
````

| Key        | Description                                                                                                                    |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `name`     | Required. Identifies the case in the report, and is unique within its file.                                                    |
| `about`    | A note for the reader, such as an issue number. Never checked.                                                                 |
| `input`    | The document to lint.                                                                                                          |
| `format`   | The extension `input` is read as, such as `rst` or `.adoc`. Defaults to `md`.                                                  |
| `rule`     | A rule file, relative to the test file, to run alone. See [Isolated and project cases](testing.md#isolated-and-project-cases). |
| `view`     | A [View](views.md) under `config/views` to read `input` through, for a rule scoped to one of its pieces.                       |
| `lang`     | The language `input` is written in, as [`Lang`](../keys/lang.md) names it, for an isolated case. Its model comes from `config/models` on the search path. A project case takes its language from the project's sections. |
| `want`     | The exact alerts, one `line:column:Check:message` per line. An empty `want` asserts that there are none.                       |
| `contains` | Text, or a list of texts, that the alerts must include.                                                                        |
| `absent`   | Text, or a list of texts, that the alerts must not include.                                                                    |

Each case needs at least one of `want`, `contains`, or `absent`. A case that asserts nothing passes whatever the rule does, so Vale refuses to run it. Use `want` when the exact output matters, `contains` when only some of it does, such as which rule produced an alert or which text it matched, and `absent` to pin down what a rule must leave alone. `about` is for the reader: why the case exists, or the issue it came from.

### [The input](testing.md#the-input)

`input` is the document itself, written in the case rather than read from a file. A multi-line document goes in a YAML block, `|`, which keeps its line breaks; the alerts' lines and columns count from its first line:

```yaml
- name: lines count from the input
  input: |
    # A heading

    This is perhaps it.
  want: |
    3:9:House.Hedging:Consider removing 'perhaps'.
```

You can write a one-line `input` plainly. Quote it if it contains `: ` or starts with a character YAML reads as syntax, such as `#`, `-`, or `[`: `input: 'Note: this is perhaps it.'`

### [Formats](testing.md#formats)

A case is read as Markdown unless its `format` names another extension, and it's parsed the way a file of that format would be. A Typst, XML, or DITA case needs the same converter a lint run of that format does. Any extension works, including one a [View](views.md) is attached to, such as `COMMIT_EDITMSG`.

### [Views](testing.md#views)

A rule scoped to one of a View's pieces, such as `subject`, sees nothing in an isolated case, since an isolated case loads nothing from the project, including its Views. `view` names the View to read `input` through, from `config/views` on the [`StylesPath`](../keys/stylespath.md):

```yaml
# styles/House/SubjectPeriod.yml
extends: existence
message: "A subject doesn't end with a period."
level: error
scope: subject
nonword: true
raw:
  - '\.$'
tests:
  - name: fires on the subject
    format: COMMIT_EDITMSG
    view: Commit
    input: |
      Fix the thing.

      The body can end with a period.
    want: |
      1:14:House.SubjectPeriod:A subject doesn't end with a period.
```

## [Isolated and project cases](testing.md#isolated-and-project-cases)

An **isolated** case runs one rule and nothing else: not the rest of its style, and not your [`.vale.ini`](.vale.ini.md). It reports at every level, so it says exactly what the rule matches. A case under a rule's `tests` is isolated to that rule, and a `.test.yml` case is isolated when it specifies a `rule`.

A **project** case, a `.test.yml` case with no `rule`, is linted by the configuration a `vale` run in that directory would use: its sections, scopes, [`MinAlertLevel`](../keys/minalertlevel.md), and every style it enables. It tells you whether the rule applies to real documents. Its `format` has to be one your configuration covers, or nothing is linted.

What `.vale.ini` sets doesn't reach an isolated case. That includes [`TokenIgnores`](../keys/tokenignores.md) and [`BlockIgnores`](../keys/blockignores.md), so text the project skips is still matched there. To test a rule together with the project's ignores, write a project case.

An isolated rule keeps the name a project run gives it, so a case can move between the two without its `want` changing.

## [Running them](testing.md#running-them)

With no arguments, `vale test` searches the working directory. Name files or directories to run only those:

```bash
vale test styles/House
vale test styles/House/Hedging.yml
```

A failed case shows what was expected against what came back:

```console
$ vale test

✗ flags a hedge — output does not match

  from  styles/House/Hedging.yml

    - 1:2:House.Hedging:Consider removing 'Perhaps'.
    + 1:1:House.Hedging:Consider removing 'Perhaps'.

    - expected   + actual

  ERROR   2 files — 4 passed, 1 failed
```

A failing case of a [`sequence`](../checks/sequence.md) rule also shows `input` as the tagger read it, one `word/TAG` per token, since the tags are what the rule matched and nothing in the YAML shows them:

```
  tags  The/DT old/JJ house/NN ./.
```

`--output=JSON` prints the same results as JSON, with each failure's `reason`, `got`, `want`, and, for a sequence rule, `tags`.

### [Coverage](testing.md#coverage)

A passing run doesn't tell you anything about rules without a case. With `--coverage`, every rule under the given paths has to produce an alert in at least one case:

```console
$ vale test --coverage

✗ 1 rule produced no alert in any case

    House.Silent

  ERROR   2 files — 5 passed, 0 failed, 1 uncovered
```

## [Script rules](testing.md#script-rules)

A [`script`](../checks/script.md) rule is tested like any other, by linting an input with it. The case runs the rule's real script, whether it's written inline or kept in `config/scripts` on the `StylesPath`, so there's nothing to extract or load into a separate runner:

```yaml
# styles/House/Sections.yml
extends: script
message: 'Consider inserting a new section heading at this point.'
level: suggestion
scope: raw
script: Sections.tengo
tests:
  - name: flags the fourth paragraph of a section
    input: |
      # Intro

      One.

      Two.

      Three.

      Four.
    want: |
      9:1:House.Sections:Consider inserting a new section heading at this point.
  - name: a new heading resets the count
    input: |
      # Intro

      One.

      # Next

      Two.
    want: ''
```

Give each edge case its own case as you find it, so a later change to the script that breaks it fails the run. An off-by-one in the paragraph count shows up as a diff:

```console
✗ flags the fourth paragraph of a section — output does not match

  from  styles/House/Sections.yml

    - 9:1:House.Sections:Consider inserting a new section heading at this point.
    + 7:1:House.Sections:Consider inserting a new section heading at this point.
```

A script that doesn't compile fails every case of its rule as one that could not run, and the run exits `2`.

A [module](../checks/script.md#a-styles-own-modules) several scripts share has cases of its own, in a `.test.yml` beside it. A case gives a `script` in place of an `input`. The script imports as a rule of that style does, and its `result` is compared with `want`. Requires Vale v3.31.0 or later.

```yaml
# styles/House/lib/names.test.yml
- name: a title
  script: |
    names := import("House/lib/names")
    result := names.is_title("A Title")
  want: true
```

A string is compared as it is, a number or a boolean as it's written, and a list or a map as JSON, such as `want: '["a", "b"]'`.

## [Packages](testing.md#packages)

A package whose rules [extend](styles.md#extending-another-rule) another package names it in the package's own `.vale.ini`, the way [Packages](../keys/packages.md) does for a project. `vale test` installs what a package names into a temporary `StylesPath` for the run. Its cases then resolve without a synced project. A package already on the `StylesPath` is used as it is.

A package root is the nearest directory above a rule that contains both a `.vale.ini` and a `styles` directory, the layout `vale sync` installs.

## [In CI](testing.md#in-ci)

`vale test` exits like a lint run:

| Code | Meaning                                                                                                                              |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `0`  | Each case passed.                                                                                                                    |
| `1`  | A case failed, or, with `--coverage`, a rule was uncovered.                                                                          |
| `2`  | A case could not run because a rule failed to load or a View was not found, or the run didn't find any cases. The rest still report. |

```yaml
# .github/workflows/styles.yml
- run: vale test --coverage styles
```
