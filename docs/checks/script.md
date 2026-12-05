# script

Learn about the script extension point.

{% hint style="warning" %}
When using `script`-based rules, you're limited to the standard Go [regex syntax](https://pkg.go.dev/regexp/syntax).
{% endhint %}

| Name     | Type     | Description                                            |
| -------- | -------- | ------------------------------------------------------ |
| `script` | `string` | The [Tengo](https://tengolang.com/) script to execute. |
| `timeout` | `number` | How long the script may run on one block, in seconds. The default is 2. |

`script` allows for the creation of arbitrary logic-based rules using [Tengo](https://tengolang.com/), a Go-like scripting language.

```yaml
extends: script
message: 'Consider inserting a new section heading at this point.'
link: https://tengolang.com
scope: raw
script: MyScript.tengo
```

Where `MyScript.tengo` is the Tengo script, stored in `<StylesPath>/config/scripts`. It is compiled once with the rule and run once per block of its scope.

````go
text := import("text")

matches := []
// at most 3 paragraphs per section
p_limit := 3

// Remove all instances of code blocks
// since we don't want to count inter-block
// newlines as a new paragraph.
document := text.re_replace("(?s) *(\n```.*?```\n)", scope, "")

count := 0
for line in text.split(document, "\n") {
    if text.has_prefix(line, "#") {
        count = 0 // New section; reset count
    } else if count > p_limit {
        start := text.index(scope, line)
        matches = append(matches, {begin: start, end: start + len(line)})
        count = 0
    } else if text.trim_space(line) == "" {
        count += 1
    }
}
````

{% stepper %}
{% step %}
Use Tengo’s [`text`](https://github.com/d5/tengo/blob/master/docs/stdlib-text.md) module, which provides a number of string- and regex-related utility functions.
{% endstep %}

{% step %}
Process the content in the `scope` variable. `scope` contains text based on the `scope: <scope>` setting for the rule. For more information, see [Scoping](../topics/scopes.md).
{% endstep %}

{% step %}
Populate the `matches` array with rule matches. Each match must be a map with the keys:

* `begin`: where the match begins in the content provided by the `scope` variable.
* `end`: where the match ends in the content provided by the `scope` variable.
* `message`, optionally: a message for this match, in place of the rule's own. Its `%s` is the matched text.
{% endstep %}
{% endstepper %}

Run on a section of five one-line paragraphs, the script flags the fourth one:

```markdown
# Intro

One.

Two.

Three.

Four.

Five.

# Next

Six.
```

```bash
test.md:9:1:style.Sections:Consider inserting a new section heading at this point.
```

## [Parameters](script.md#parameters)

A script's `params` are variables it reads by name, with the values a project can change from its configuration:

```yaml
# House/LongWords.yml
extends: script
message: "This word is longer than the limit."
scope: paragraph
params:
  max: 12
  allowed: []
script: |
  text := import("text")
  matches := []
  for m in text.re_find(`\w+`, scope, -1) {
    word := m[0].text
    ok := false
    for a in allowed {
      if a == word { ok = true }
    }
    if len(word) > max && !ok {
      matches = append(matches, {begin: m[0].begin, end: m[0].end})
    }
  }
```

```ini
House.LongWords[max] = 18
House.LongWords[allowed] = internationalization, characterization
```

A value arrives as what it spells: `18` is a number, `true` and `false` are booleans, and anything else is a string. When the default is a list, the setting is read as a list too, with its items divided by commas, or by semicolons when an item contains a comma. Setting a list requires Vale v3.30.0 or later.

A parameter can't take a name the script is already given, such as `scope` or `matches`. See [Parameters](../topics/.vale.ini.md#parameters) for the configuration side.

## [The page as written](script.md#the-page-as-written)

{% hint style="info" %}
Requires Vale v3.30.0 or later.
{% endhint %}

A script reads more than `scope` when it uses one of the names below without declaring it. Vale works each one out only for a script that reads it:

| Name | Value |
| ---- | ----- |
| `lines` | The scope's lines, without their line endings. |
| `line_starts` | Where each line starts in the scope, in bytes. |
| `line_code` | For each line, 0 for text, 1 for a line inside fenced code, and 2 for a fence's own line. |
| `fences` | Each block of fenced code as `[begin, end]`, in bytes, with its fences. |
| `spans` | Each code span, link, and other inline element in the scope, with its `kind`, `begin`, and `end`. A `kind` is a scope from [Inside a block](../topics/markup.md#inside-a-block), such as `link.shortcut.undefined`. |
| `blocks` | For a script on `raw`: the page's blocks in order, each with its `kind`, `begin`, `end`, and [layout counts](../topics/markup.md#layout). |
| `rows` | For a script on a table: one entry per row, with the fields `text`, `at` (its offset in the scope), `cells`, `pipes` (the column each pipe is shown in), and `gaps` (the spaces beside each pipe). |

On a [block as written](../topics/markup.md#blocks-as-written), the block's layout counts are names too, as they are in a `metric` formula.

A match can give a `line` of the scope (counted from 0) with no `begin` or `end`. When it gives all three, `begin` and `end` are counted within that line:

```yaml
extends: script
message: "A table before the page's first second-level heading."
scope: raw
script: |
  matches := []
  seen := false
  for b in blocks {
    if b.heading_level == 2 { seen = true }
    if b.kind == "table" && !seen {
      matches = append(matches, {begin: b.begin, end: b.begin + 1})
    }
  }
```

```yaml
extends: script
message: "A heading below the second level, after a blank line."
scope: 'raw & doc(:heading)'
script: |
  matches := []
  if heading_level > 2 && blank_before > 0 {
    matches = append(matches, {line: 0, begin: 0, end: heading_level})
  }
```

## [Time limit](script.md#time-limit)

{% hint style="info" %}
Requires Vale v3.30.0 or later.
{% endhint %}

A script gets 2 seconds on each block. When one runs out of time on a file, Vale skips that rule for that file and prints a warning. Every other rule still reports:

```text
W101 Skipped House.Sections on docs/reference.md, where it did not finish within 2s. To give it longer: House.Sections[timeout] = 10
```

A rule that runs out of time on more than three files ends the run with an error, since a script that never returns would otherwise be waited on for every file. With [`--cache`](../topics/cli.md), a file that had a rule skipped is linted again on the next run.

`timeout` raises the limit for one rule, in the rule or from a configuration:

```ini
House.Sections[timeout] = 10
```

## [Testing](script.md#testing)

A script is easiest to change safely with cases beside it. List them under the rule's `tests` and run [`vale test`](../topics/testing.md): each case lints its input with the real script (from `config/scripts` or inline) and compares the alerts. See [Script rules](../topics/testing.md#script-rules).
