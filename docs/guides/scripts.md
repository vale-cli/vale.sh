# Scripts

Learn what a script rule can leave to Vale.

A [`script`](../checks/script.md) rule on the `raw` scope is given the page as one string, and a script that works out the page's structure from that string is long, slow, and wrong on the pages its author didn't think of. Vale has already read the page, and it hands a script what it found.

This guide goes through the code scripts most often carry, and what replaces each.

{% hint style="info" %}
The names and functions below require Vale v3.32.0 or later, unless their own documentation gives an earlier release.
{% endhint %}

## [Lines and offsets](scripts.md#lines-and-offsets)

A script that splits the page into lines has to keep count of where each line starts:

```go
cursor := 0
for line in text.split(scope, "\n") {
  for m in text.re_find(`<br */?>`, line, -1) {
    matches = append(matches, {begin: cursor + m[0].begin, end: cursor + m[0].end})
  }
  cursor += len(line) + 1
}
```

Searching the page for the line with `text.index(scope, line)` is shorter and finds the first copy of a line that is written twice.

`lines` is the page's lines, and a match can name its `line`, with `begin` and `end` counted within it:

```go
for i, line in lines {
  for m in text.re_find(`<br */?>`, line, -1) {
    matches = append(matches, {line: i, begin: m[0].begin, end: m[0].end})
  }
}
```

## [Fenced code](scripts.md#fenced-code)

A script that follows the page's fences with a flag of its own misses a fence inside a list, a longer fence around a shorter one, and a fence that nothing closes. `line_code` says of each line whether it is text (0), inside fenced code (1), or a fence (2):

```go
for i, line in lines {
  if line_code[i] != 0 { continue }
  // ...
}
```

## [Comments and front matter](scripts.md#comments-and-front-matter)

Deleting what a rule shouldn't read moves everything after it, so a match can no longer be placed:

```go
clean := text.re_replace("(?s)```.*?```", scope, "")
clean = text.re_replace("(?s)<!--.*?-->", clean, "")
```

`vale.mask` writes over each range in spaces instead, and `fences`, `comments`, `directives`, and `front_matter` are the ranges, read as the page's format writes them:

```go
vale := import("vale")
prose := vale.mask(scope, fences, comments, directives, front_matter)
```

A match in `prose` is where it is on the page. The same line serves Markdown's `<!-- -->`, AsciiDoc's `//` and `////`, and reStructuredText's `..`.

## [Includes, conditionals, and tags](scripts.md#includes-conditionals-and-tags)

A script that reads the page a line at a time carries a pattern for each kind of line to step over: an attribute entry, an `ifdef`, an `include`, an `import`, a shortcode. [`directives`](../checks/script.md#directives) is those lines in every format Vale reads them in, each with its `kind` and its `name`, so a rule about them is a loop:

```go
for d in directives {
  if d.kind == "conditional" && d.name == "internal" {
    matches = append(matches, {begin: d.begin, end: d.end})
  }
}
```

## [Blocks](scripts.md#blocks)

A script that tells a heading from a list item from a paragraph by matching each line against a pattern is reading the page a second time. `blocks` is the page's blocks in order, each with its `kind`, where it is, and its [layout counts](../topics/markup.md#layout):

```go
last := 0
for b in blocks {
  if b.heading_level == 0 { continue }
  if last > 0 && b.heading_level > last + 1 {
    matches = append(matches, {begin: b.begin, end: b.end})
  }
  last = b.heading_level
}
```

A rule about one kind of block doesn't need the page at all. A scope such as `raw & doc(:heading)` runs the script on each heading as written.

## [Numbered lists](scripts.md#numbered-lists)

A script that follows the next number each list expects, at each depth, has to know where a list ends and another begins. A block that is an ordered list's item has its place in the list as `item` and the number it's written with as `number`:

```go
for b in blocks {
  if b.item > 0 && b.number != b.item {
    matches = append(matches, {begin: b.begin, end: b.begin + 1})
  }
}
```

## [Line length](scripts.md#line-length)

A script that measures each line has to leave alone the line that can't be broken, such as one that is a long address. A block's `width` is its longest line, and its `wrap` is how far along a line its last word starts, at most, so a line is too long only when it could have ended sooner:

```go
for b in blocks {
  if b.kind != "pre" && b.wrap > 80 {
    matches = append(matches, {begin: b.begin, end: b.end})
  }
}
```

Both counts are [layout counts](../topics/markup.md#layout), so a [`metric`](../checks/metric.md) rule reads them with no script at all.

## [Sections](scripts.md#sections)

A script that splits the page on a pattern for headings finds the `#` lines in code, and reads one format. `sections` is the page divided at its headings, each with its `level`, its `title`, and the range of its `body`:

```go
for s in sections {
  body := scope[s.body[0]:s.body[1]]
  // ...
}
```

## [Paired delimiters](scripts.md#paired-delimiters)

A script that checks that every `ifdef` has its `endif`, or that every `----` is closed, keeps a stack. `vale.pairs` returns what didn't pair:

```go
vale := import("vale")
for m in vale.pairs(scope, `(?m)^ifn?def::(\S*)\[\]$`, `(?m)^endif::(\S*)\[\]$`, comments) {
  matches = append(matches, {begin: m.begin, end: m.end})
}
```

## [Sentences and words](scripts.md#sentences-and-words)

Splitting on `[.!?]` ends a sentence at "e.g." and at "3 p.m.", and splitting on spaces counts a dash as a word. `vale.sentences` and `vale.words` are how Vale itself reads a text:

```go
vale := import("vale")
lengths := []
for s in vale.sentences(scope) {
  lengths = append(lengths, len(vale.words(s.text)))
}
spread := vale.stats(lengths).sd
```

## [Parts of speech](scripts.md#parts-of-speech)

A list of every past participle, to find a passive sentence, is never the whole list. `vale.tagged` gives each word its part of speech, as a [`sequence`](../checks/sequence.md) rule reads it:

```go
for t in vale.tagged(scope) {
  if t.tag == "VBN" {
    // a past participle
  }
}
```

## [Capitalization](scripts.md#capitalization)

A script that checks title case with a list of the words to leave in lowercase has written half of a [`capitalization`](../checks/capitalization.md) rule. `vale.cased` is that rule's check, for a text the script chooses, such as a link's:

```go
c := vale.cased(l.text, "$title")
if !c.ok {
  matches = append(matches, {begin: l.begin, end: l.end, args: [c.want]})
}
```

## [Regular expressions](scripts.md#regular-expressions)

The `text` module's patterns have no lookarounds and no backreferences, and `text.re_find` fails on a group that took no part in a match. [`vale.regex`](../checks/script.md#regular-expressions) has both, and gives such a group as `undefined`.

## [Links](scripts.md#links)

A script that looks for links with a pattern finds the ones in code, and misses the ones a format writes another way. `links`, `anchors`, and `definitions` are [the page's own](../checks/script.md#links-anchors-and-definitions).

## [One spelling of two](scripts.md#one-spelling-of-two)

A script that looks for both "color" and "colour" and reports the page that has each is a [`consistency`](../checks/consistency.md) rule:

```yaml
extends: consistency
message: "Inconsistent spelling of '%s'."
either:
  color: colour
  organization: organisation
```

## [Running a script](scripts.md#running-a-script)

A copy of a script that runs outside of Vale, kept for trying it out, goes out of date. A rule's [`tests`](../topics/testing.md#script-rules) run the real script on an input and compare its alerts, and `vale test` runs them all.
