# script

Learn about the script extension point.

A `script` rule is a program. The other checks each take a pattern, a list, or a formula, and do one thing with it. A script computes its matches in code. Vale runs it on every block of its scope and hands it the page as Vale parsed it: its [sections, links, and blocks](script.md#the-page-as-written), and [functions](script.md#functions) that split a text into sentences and words and tag each word's part of speech.

| Name     | Type     | Description                                            |
| -------- | -------- | ------------------------------------------------------ |
| `script` | `string` | The [Tengo](https://tengolang.com/) script to execute. |
| `setup`  | `string` | A script to run once, before `script`: what it declares is there for `script` on every block. See [Setup](script.md#setup). |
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
* `args`, optionally: a list of strings that fill the `%s` of the rule's own `message`, in place of the matched text. Requires Vale v3.31.0 or later.
* `fix`, optionally: what the match should be instead, as a string or a list of them. An editor offers each as a replacement. Requires Vale v3.31.0 or later.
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
| `links` | For a script on `raw`: each link the page writes, with its `kind`, `target`, `text`, `begin`, `end`, and `line`. A `kind` is `link`, `image`, `autolink`, `reference`, or `footnote`. |
| `anchors` | For a script on `raw`: each id a link can point at, with its `id`, `kind` (`heading` or `anchor`), `begin`, `end`, and `line`. |
| `definitions` | For a script on `raw`: each label the page defines, with its `label`, `kind` (`link` or `footnote`), `target`, `used`, `begin`, `end`, `line`, `from`, and `to`. |
| `sections` | For a script on `raw`: the page by its headings, each with its `level`, `title`, `begin`, `end`, `body`, and `all`. Requires Vale v3.32.0 or later. |
| `comments` | For a script on `raw`: each comment on the page as `[begin, end]`, in bytes, as the page's format writes one. Requires Vale v3.32.0 or later. |
| `directives` | For a script on `raw`: each line the page's toolchain reads and its reader doesn't, with its `kind`, `name`, `begin`, and `end`. Requires Vale v3.32.0 or later. |
| `front_matter` | For a script on `raw`: the page's [front matter](../topics/markup.md#front-matter-and-footnotes) as `[begin, end]`, or `undefined` on a page with none. Requires Vale v3.32.0 or later. |
| `vocab` | The accepted terms of the [vocabularies](../keys/vocabularies.md) the file reads: the top level's and those its sections add, each as written in `accept.txt`. A script's own `vocab`, declared or passed as a parameter, is used instead. Requires Vale v3.32.0 or later. |
| `rows` | For a script on a table: one entry per row, with the fields `text`, `at` (its offset in the scope), `cells`, `pipes` (the column each pipe is shown in), and `gaps` (the spaces beside each pipe). |

On a [block as written](../topics/markup.md#blocks-as-written), the block's layout counts are names too, as they are in a [`metric`](metric.md) formula.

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

## [Setup](script.md#setup)

{% hint style="info" %}
Requires Vale v3.31.0 or later.
{% endhint %}

A script runs on every block of its scope, and so does everything in it: an import, a table, a function. `setup` is the part that doesn't change with the block. It runs once, and the names it declares are there for `script` each time:

```yaml
extends: script
message: "'%s' has a shorter form."
scope: text
setup: |
  text := import("text")
  short := {"in order to": "to", "due to the fact that": "because"}
  find := func(s) {
    out := []
    for long, unused in short {
      for m in text.re_find("(?i)" + long, s, -1) {
        out = append(out, {begin: m[0].begin, end: m[0].end, fix: short[long]})
      }
    }
    return out
  }
script: |
  matches := find(scope)
```

A function declared in `setup` can read `scope` and the other names Vale gives a script: it reads them when `script` calls it. A name belongs to one of the two, and `script` can't declare one `setup` has.

Treat what `setup` declares as read-only. Vale runs a rule on several blocks at once, each with its own copy, so a value `script` changes is not the same on the next block as it would be in a run of one.

## [Links, anchors, and definitions](script.md#links-anchors-and-definitions)

{% hint style="info" %}
Requires Vale v3.31.0 or later.
{% endhint %}

`links`, `anchors`, and `definitions` are the page's own, read as Vale reads each format, so one script serves Markdown, AsciiDoc, reStructuredText, and the rest. `begin` and `end` are where the target, id, or label is written in the scope, and `line` counts from 0. Nothing inside a block of code is listed.

A `reference` is a link written with a label, such as `[text][label]`. Its `text` is the label and its `target` is what the label's definition gives, or empty when the page doesn't define it. A `footnote` is a reference to a footnote, with the footnote's label as its `text`. An anchor whose id Vale made from a heading is placed on the heading's line. A definition's `from` and `to` are the lines it's written on, with the indented lines under it, so a fix can move it whole.

```yaml
extends: script
message: "%s '%s'."
scope: raw
script: |
  matches := []
  for d in definitions {
    if !d.used {
      matches = append(matches, {begin: d.begin, end: d.end, args: ["Nothing uses", d.label]})
    }
  }
  for l in links {
    if l.kind == "reference" && l.target == "" {
      matches = append(matches, {begin: l.begin, end: l.end, args: ["Nothing defines", l.text]})
    }
  }
```

## [Functions](script.md#functions)

{% hint style="info" %}
Requires Vale v3.31.0 or later.
{% endhint %}

A script imports Tengo's `text`, `fmt`, and `math` modules, Vale's own `vale` module, the modules of its own style, and the modules under `config/scripts`. None of them has access to files, the network, or other programs (see [Security and privacy](../topics/security.md#rules-and-scripts)). The [Scripts](../guides/scripts.md) guide goes through the code scripts most often carry, and the function or field that replaces each.

### [The `vale` module](script.md#the-vale-module)

| Function | Returns |
| -------- | ------- |
| `width(s)` | How many columns `s` takes when shown: 2 for a wide character such as a CJK one, 0 for a combining mark, and 1 for the rest. |
| `pairs(text, open, close)` | What opens in `text` and never closes, and what closes something else or nothing. `open` and `close` are patterns whose first group is the name being paired. |
| `kept(name, text)` | What a rule kept for `text` under `name`, or `undefined`. |
| `keep(name, text, value)` | Keeps `value` for the rules that read `text` after this one, and returns what is kept. |
| `needs(name, text, keys)` | Tells Vale the rule finds nothing in a text whose kept value has none of `keys`. |
| `pattern(p)` | A pattern for `finder`, read once. |
| `finder(tokens, pattern, lo, hi)` | A search for `pattern` in a list of tokens. |
| `regex(p)` | A [regular expression](../guides/regex.md) in the syntax of Vale's other rules. |
| `mask(text, ranges...)` | `text` with each range written over in spaces. |
| `sentences(text)` | The sentences Vale reads `text` as. |
| `words(text)` | The words Vale reads `text` as, with no punctuation among them. |
| `tagged(text)` | The words of `text`, each with its part of speech. |
| `cased(text, match)` | Whether `text` is written as a [`capitalization`](capitalization.md) rule would have it, and how the rule would write it. |
| `stats(numbers)` | A list's `n`, `sum`, `mean`, `sd` (standard deviation), `min`, and `max`. |

Each entry `pairs` returns has `begin`, `end`, `name`, `open` (whether it's an opener left open), and `want` (for a closer, the name that was open, or empty when nothing was). A fourth argument lists the ranges to pass over, such as `fences`. A delimiter that opens and closes with the same line, such as AsciiDoc's `----`, is given as both patterns: it closes when one is open.

```yaml
extends: script
message: "'%s' is never closed."
scope: raw
script: |
  vale := import("vale")
  matches := []
  for m in vale.pairs(scope, `\\begin\{(\w+)\}`, `\\end\{(\w+)\}`) {
    if m.open {
      matches = append(matches, {begin: m.begin, end: m.end, args: [m.name]})
    }
  }
```

### [Regular expressions](script.md#regular-expressions)

{% hint style="info" %}
Requires Vale v3.32.0 or later.
{% endhint %}

The `text` module's `re_find` and `re_match` take Go's regular expressions, which have no lookarounds and no backreferences. `vale.regex` takes the syntax every other rule has, such as the `tokens` of an [`existence`](existence.md) rule:

```yaml
extends: script
message: "'%s' is repeated."
scope: text
setup: |
  vale := import("vale")
  twice := vale.regex(`\b(\w+) \1\b`)
script: |
  matches := []
  for m in twice.find(scope) {
    matches = append(matches, {begin: m[1].begin, end: m[1].end, args: [m[1].text]})
  }
```

| Function | Returns |
| -------- | ------- |
| `find(s)` | Each match in `s`, as a list of its groups: the whole match first, then each group in the pattern. A second argument limits how many. |
| `match(s)` | Whether the pattern is anywhere in `s`. |

A group is a map of `text`, `begin`, and `end`, as `text.re_find` returns it, and a group that took no part in a match is `undefined`. Compile a pattern in `setup`, so that it's read once and not on every block.

### [Reading only the prose](script.md#reading-only-the-prose)

{% hint style="info" %}
Requires Vale v3.32.0 or later.
{% endhint %}

A script on `raw` sees the whole page: its front matter, its comments, and its code. `mask` writes over the ranges it's given in spaces and keeps every line ending, so the result is as long as the page and a match in it is where it is on the page:

```yaml
extends: script
message: "'%s' is left in the text."
scope: raw
script: |
  vale := import("vale")
  text := import("text")
  matches := []
  prose := vale.mask(scope, fences, comments, front_matter)
  for m in text.re_find("TODO", prose, -1) {
    matches = append(matches, {begin: m[0].begin, end: m[0].end})
  }
```

A range is `[begin, end]` or a map with `begin` and `end`, and an argument is one range or a list of them, so `fences`, `comments`, `directives`, `front_matter`, `spans`, and `blocks` can each be passed as they are. An argument that is `undefined` is passed over.

`sentences` and `words` split a text as Vale does, so an abbreviation such as "e.g." ends no sentence. Each entry has `text`, `begin`, and `end`. `sentences` reads English unless a second argument names another language, such as `"de"`.

```yaml
extends: script
message: "A sentence of %s words: try to stay under 30."
scope: paragraph
script: |
  vale := import("vale")
  matches := []
  for s in vale.sentences(scope) {
    n := len(vale.words(s.text))
    if n > 30 {
      matches = append(matches, {begin: s.begin, end: s.end, args: [string(n)]})
    }
  }
```

### [Directives](script.md#directives)

{% hint style="info" %}
Requires Vale v3.32.0 or later.
{% endhint %}

A directive is a line that tells the page's toolchain what to do and says nothing to a reader. `directives` lists the page's, outside its code and its comments, each with one of five kinds:

| `kind` | AsciiDoc | reStructuredText | Org | MDX | Markdown |
| ------ | -------- | ---------------- | --- | --- | -------- |
| `include` | `include::f[]` | `.. include:: f` | `#+INCLUDE: f` | | `{% include f %}` |
| `conditional` | `ifdef::a[]`, `endif::[]` | `.. only:: a` | | | `{% if a %}` |
| `definition` | `:a: value` | `.. \|a\| replace:: x` | `#+OPTIONS: x` | | `{% assign a = 1 %}` |
| `import` | | | | `import`, `export` | |
| `tag` | | `.. note::` | `#+BEGIN_QUOTE` | `<Note>` | `{{< note >}}`, `<div>` |

LaTeX's `\input` and `\newcommand` and Typst's `#import`, `#include`, `#let`, and `#set` are read too. A directive's `name` is what it names: the file an include reads, the attribute a conditional tests, the tag. For a Liquid tag such as `{% include f %}`, it is the tag's own name.

Only the directive's own line is listed, so what a conditional or a tag wraps is still text. Markdown has no directives of its own: a shortcode, a Liquid tag, and an HTML or JSX tag alone on its line are known by how they're written.

```yaml
extends: script
message: "'%s' is included twice."
scope: raw
script: |
  matches := []
  seen := {}
  for d in directives {
    if d.kind != "include" { continue }
    if seen[d.name] {
      matches = append(matches, {begin: d.begin, end: d.end, args: [d.name]})
    }
    seen[d.name] = true
  }
```

Among a page's `blocks`, one that is nothing but directives has the `kind` `directive`, and one that is nothing but comments has `comment`.

### [Sections](script.md#sections)

{% hint style="info" %}
Requires Vale v3.32.0 or later.
{% endhint %}

`sections` is the page divided at its headings, in any format Vale reads headings in. A section's `begin` and `end` are where its heading is written, and `title` is the heading's text. `body` is what follows the heading up to the next one, and `all` runs on through the headings below it; each is a `[begin, end]` range. What a page says before its first heading is a section of level 0, with no title.

```yaml
extends: script
message: "'%s' has fewer than 25 words under it."
scope: raw
script: |
  vale := import("vale")
  matches := []
  for s in sections {
    body := vale.mask(scope[s.all[0]:s.all[1]], fences)
    if s.level > 0 && len(vale.words(body)) < 25 {
      matches = append(matches, {begin: s.begin, end: s.end, args: [s.title]})
    }
  }
```

### [Parts of speech](script.md#parts-of-speech)

{% hint style="info" %}
Requires Vale v3.32.0 or later.
{% endhint %}

`tagged` returns a text's words as a [`sequence`](sequence.md) rule reads them. Each has `text`, `begin`, `end`, and a `tag`: its [part of speech](sequence.md), such as `VBN` for a past participle. It reads English unless a second argument names another language.

```yaml
extends: script
message: "More than a third of this paragraph's sentences are passive."
scope: paragraph
script: |
  vale := import("vale")
  matches := []
  passive := 0
  sents := vale.sentences(scope)
  for s in sents {
    toks := vale.tagged(s.text)
    for i := 0; i + 1 < len(toks); i++ {
      if toks[i].tag[:2] == "VB" && toks[i+1].tag == "VBN" {
        passive++
        break
      }
    }
  }
  if len(sents) > 2 && passive * 3 > len(sents) {
    matches = append(matches, {begin: 0, end: len(scope)})
  }
```

### [Capitalization](script.md#capitalization)

{% hint style="info" %}
Requires Vale v3.32.0 or later.
{% endhint %}

`cased` asks of any text what a [`capitalization`](capitalization.md) rule asks of its scope. Its second argument is the rule's `match` (`$title`, `$sentence`, `$lower`, `$upper`, or a pattern), and it returns `ok` and `want`, the text as the rule would write it:

```yaml
extends: script
message: "Write this link's text as '%s'."
scope: raw
script: |
  vale := import("vale")
  matches := []
  for l in links {
    if l.kind != "link" || l.text == l.target { continue }
    c := vale.cased(l.text, "$title")
    if !c.ok {
      matches = append(matches, {begin: l.begin, end: l.end, args: [c.want]})
    }
  }
```

A third argument is a map of the rule's `style`, `exceptions`, `indicators`, `prefix`, and `threshold`, such as `{style: "Chicago", exceptions: ["macOS"]}`. The project's vocabulary isn't read on its own; pass `{exceptions: vocab}` to use it.

### [Sharing work between rules](script.md#sharing-work-between-rules)

Rules that read the same block often start with the same work, such as splitting it into words. `keep` leaves a value for the rules after it, and `kept` reads it back:

```go
words := vale.kept("words", scope)
if is_undefined(words) {
  words = vale.keep("words", scope, text.fields(scope))
}
```

A kept value is data: strings, numbers, lists, and maps, with no function in it. It can't be changed once kept, and the first rule to keep a value for a text is the one whose value stays. Vale holds the newest values up to a size and works out the rest again.

When the kept value is a map, `needs` lets a rule skip the blocks that can't match. A rule that calls `vale.needs("seen", scope, ["cat", "dog"])` isn't run again on a block whose `seen` map has neither key. What a rule says on its first run stands for the rule, so call it the same way on every block.

### [Patterns over tokens](script.md#patterns-over-tokens)

`finder` looks for a pattern in a list of tokens. A token is a map of whatever the script put there, and a pattern is a list headed by its kind:

| Pattern | Matches |
| ------- | ------- |
| `["seq", [p, ...]]` | Each in turn. |
| `["first", [p, ...]]` | The first that matches. |
| `["longest", [p, ...]]` | The one that takes the most tokens. |
| `["all", [p, ...]]` | All of them at the same place. |
| `["opt", p]` | `p`, or nothing. |
| `["many", p, n]` | `p` over and over, `n` times at the least. |
| `["within", [p, ...]]` | The first, then each of the rest inside the one before. |
| `["not", p]` | One token, where `p` doesn't match. |
| `["any"]` | One token. |
| `["start", p]` | Nothing, at the first place `p` matches in the span. |
| `["end", p]` | Nothing, at or after the last place `p` matches. |

One token is asked for by a field of its:

| Pattern | Matches a token whose field |
| ------- | --------------------------- |
| `["is", field, value]` | Is `value`. |
| `["like", field, text]` | Is `text`, in lowercase. |
| `["in", field, [v, ...]]` | Is one of these. |
| `["among", field, [v, ...]]` | Is one of these, in lowercase. |
| `["has", field, bits]` | Has every one of `bits`. |
| `["some", field, bits]` | Has one of `bits`. |
| `["set", field]` | Is there at all. |
| `["test", f]` | Is anything, when `f(token)` says so. |
| `["test_at", f]` | Is anything, when `f(tokens, index)` says so. |

`lo` and `hi` are the span a match is read in: two numbers, or a list of each with one entry per token, so a match stays inside its sentence. A fifth argument lists the tokens to look from, and a sixth, when true, asks for every match, the empty and the overlapping too.

Calling the finder returns the matches, each `[start, end, lo, hi]`:

```yaml
extends: script
message: "Write '%s' as one word."
scope: text
setup: |
  text := import("text")
  vale := import("vale")
  words := func(s) {
    toks := []
    for m in text.re_find("[A-Za-z]+", s, -1) {
      toks = append(toks, {t: m[0].text, begin: m[0].begin, end: m[0].end})
    }
    return toks
  }
  two := vale.pattern(["seq", [["like", "t", "data"], ["among", "t", ["base", "set"]]]])
script: |
  toks := words(scope)
  matches := []
  for m in vale.finder(toks, two, 0, len(toks))() {
    matches = append(matches, {begin: toks[m[0]].begin, end: toks[m[1]-1].end})
  }
```

A pattern with a `test` in it asks the script for each answer. The call returns a map, `{test, at, tokens}`, in place of the matches, and the script calls the finder again with what the test says:

```go
find := vale.finder(toks, p, 0, len(toks))
r := find()
for !is_array(r) {
  r = find(r.tokens ? r.test(toks, r.at) : r.test(toks[r.at]))
}
```

### [A style's own modules](script.md#a-styles-own-modules)

A function several rules share goes in a `.tengo` file inside the style, and is imported by its place under the [`StylesPath`](../keys/stylespath.md) without the extension. `import("House/lib/names")` reads `styles/House/lib/names.tengo`:

```go
// styles/House/lib/names.tengo
text := import("text")

export {
  is_title: func(s) { return text.title(s) == s }
}
```

```yaml
extends: script
message: "Write '%s' in title case."
scope: heading
script: |
  names := import("House/lib/names")
  matches := []
  if !names.is_title(scope) {
    matches = append(matches, {begin: 0, end: len(scope)})
  }
```

A rule imports from its own style and from `config/scripts`. A module is given what the rule passes it: it can't read `scope` or the rule's other names.

A module imported at the top of a rule is set up once and kept from block to block, so what it holds is there on the next one. A module that exports data alone, with no function, is read once for the whole style and shared by its rules: it can't be changed.

### [Modules for every style](script.md#modules-for-every-style)

{% hint style="info" %}
Requires Vale v3.32.0 or later.
{% endhint %}

A module that more than one style uses goes under `config/scripts` in the `StylesPath`, and any rule imports it by that place. `import("config/scripts/names")` reads `styles/config/scripts/names.tengo`:

```yaml
extends: script
message: "Write '%s' in title case."
scope: heading
script: |
  names := import("config/scripts/names")
  matches := []
  if !names.is_title(scope) {
    matches = append(matches, {begin: 0, end: len(scope)})
  }
```

A style's own module can import one too. A package that depends on a module here has to ship it in its own `config/scripts` folder, so a style that is distributed on its own is better served by a module inside it.

## [Time limit](script.md#time-limit)

{% hint style="info" %}
Requires Vale v3.30.0 or later.
{% endhint %}

A script gets 2 seconds on each block. When one runs out of time on a file, Vale skips that rule for that file and prints a warning. Every other rule still reports:

```text
W101 Skipped House.Sections on docs/reference.md, where it did not finish within 2s. To give it longer: House.Sections[timeout] = 10
```

A rule that runs out of time on more than three files ends the run with an error, since a script that never returns would otherwise be waited on for every file. With [`--no-skip`](../topics/cli.md#options) (Vale v3.33.0 or later), running out of time on any file is an error. With [`--cache`](../topics/cli.md), a file that had a rule skipped is linted again on the next run.

A search with [`vale.regex`](script.md#regular-expressions) counts toward the script's time. A search of `scope` stops when the script's time is up; a search of any other string stops after 2 seconds (Vale v3.33.0 or later). So does a search with the `text` module, such as `text.re_find`.

`timeout` raises the limit for one rule, to a minute at most, in the rule or from a configuration:

```ini
House.Sections[timeout] = 10
```

## [Size limits](script.md#size-limits)

{% hint style="info" %}
Requires Vale v3.33.0 or later.
{% endhint %}

A script past one of these limits is an error:

| What | Limit |
| ---- | ----- |
| The script's source, or a module it imports | 16 MiB |
| Brackets inside brackets | 1,000 deep |
| A string it builds | 64 MiB |
| An array it builds | 8 million items |

## [Errors](script.md#errors)

A script that doesn't compile stops the run when the rule loads, and one that fails while it runs stops the run there. Either way the error is an `E201` at the line of the script: in the rule's `script` or `setup` block, or in the `.tengo` file the rule names.

```text
styles/House/Sections.yml:9:E201:Compile Error: unresolved reference 'nope'
```

## [Testing](script.md#testing)

A script is easiest to change safely with cases beside it. List them under the rule's `tests` and run [`vale test`](../topics/testing.md): each case lints its input with the real script (from `config/scripts` or inline) and compares the alerts. See [Script rules](../topics/testing.md#script-rules).
