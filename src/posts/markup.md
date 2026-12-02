---
title: 'Vale lints markup now'
description: 'Vale 3.30.0 reads a page as it is written, block by block. The same checks that enforce a style guide can now enforce how a document is marked up, and a new style reproduces markdownlint rule for rule.'
date: '2026-12-01'
tags: ['formats', 'releases']
release: 'v3.30.0'
imageAlt: 'A Markdown page sketched as blocks, with a heading, a list, a table, and a code block each outlined and one alert on a line of markup.'
draft: true
---

<script>
  import Callout from '$lib/components/blog/Callout.svelte';
</script>

Vale has always read the markup to skip it. It finds the prose in a Markdown page, a reStructuredText file, or a Go comment, and checks that. Whether the page's headings skip a level, whether a list is indented two spaces or four, whether a code block has a language: those questions went to a second tool.

Vale 3.30.0 answers them itself. A rule can now read a page as it is written, one block at a time. The checks you already know (`existence`, `metric`, and `consistency`) run on those blocks.

## Six years of "out of scope"

People have asked for this since 2018. In 2020, a writer on GitLab's documentation team [asked for a way to match raw markup](https://github.com/vale-cli/vale/issues/178), hoping to "one day have a full suite of styles that would let us drop `markdownlint` completely." The answer then:

> I'm of the belief that a well-implemented linter for Markdown (or another such format) shouldn't rely on regex for its understanding of the format.

That request became `scope: raw`, which gives a rule the whole file as one string. It was enough for simple patterns, and it had the problem the answer warned about. A rule on `raw` has to work out for itself where a code block ends and whether a `#` is a heading.

The position hasn't changed. A rule no longer has to understand the format. Vale's parser does, and it now tells a rule where things are.

## A page as it is written

A scope selects the blocks of a page by what they are:

```yaml
extends: metric
message: "Put a blank line after this code block."
scope: 'raw & doc(pre.fenced)'
formula: blank_after < 1 && last == 0
```

`raw & doc(...)` is each block the selector matches, with its markers and indentation, exactly as the file has it. The selector is CSS over the page's structure, the same as in a `doc(...)` scope for prose.

Each block comes with counts a `metric` formula can read. Indentation and the blank lines around a block are counts. So are a heading's level, the level of the heading before it, and an item's position in its list. With those, a heading that skips a level is one line:

```yaml
extends: metric
message: "Don't skip a heading level."
scope: 'raw & doc(h1, h2, h3, h4, h5, h6)'
formula: heading_prev > 0 && heading_level > heading_prev + 1
```

## Inside a block

A block has code spans, links, emphasis, comments, and tags in it, and a rule about one of them shouldn't have to find it first. Each is a scope of its own:

```yaml
extends: existence
message: "No definition on this page has the label this link uses."
scope: 'raw & link.full.undefined'
tokens:
  - '\A.'
```

`raw & code` is each code span, `raw & url` is where each link goes, and `raw & emphasis` is each emphasis from its opening marker to its closing one. A link written with a label knows whether the page defines that label, and a definition knows whether any link uses it.

The same names exclude. A rule about bare URLs adds `& ~code & ~link` and stops reporting the ones in code spans and link targets.

## One way to write it

Most markup rules are a choice between equivalent ways of writing something. A `consistency` rule now names them:

```yaml
extends: consistency
message: "Write emphasis one way on a page: '*' or '_'."
scope: 'raw & emphasis & ~emphasis.intraword'
options:
  asterisk: '\A\*'
  underscore: '\A_'
```

A page keeps whichever it uses first. To require one of them on every page, set it in `.vale.ini`:

```ini
markdownlint.EmphasisStyle[prefer] = underscore
```

## Fixes

`vale fix --apply` works on these rules. A rule's action rewrites what it matched, Vale lints the page again, and it repeats until a pass doesn't change the page. A fix that leaves another rule reporting something new is taken back.

## The proof: markdownlint as a style

Real rules have to fit in a design like this. The [Markdown](https://github.com/vale-cli/Markdown) package is all 53 markdownlint rules written as a Vale style, most of them a scope and a pattern or formula:

```ini
StylesPath = styles
Packages = Markdown

[*.md]
BasedOnStyles = markdownlint
```

The rules have the names markdownlint gives them (`HeadingIncrement`, `UlIndent`, `NoBareUrls`), and the tool's inline comments are converted to Vale's by a script in the package.

Both tools ran over five documentation sets with their default settings:

| Documentation | Alerts from both | Only markdownlint | Only Vale |
| --- | ---: | ---: | ---: |
| GitLab | 101,118 | 0 | 0 |
| Node.js | 74,421 | 0 | 0 |
| Docker | 25,855 | 0 | 0 |
| vale.sh | 1,566 | 0 | 0 |
| The Rust Programming Language | 1,461 | 0 | 0 |

That is 204,421 alerts on the same lines, with none missed and none extra. Where markdownlint has a fix, the style's fix leaves the same page for 37 of the two tools' rules.

<Callout kind="aside" title="Our numbers">
Both tools ran with their default rules and with inline configuration off. Pages that switch Vale off with a comment were left out. `NoBlanksBlockquote` and `NoMultipleBlanksAtEnd` report one line away from where markdownlint does, and the comparison allows for that. Non-default options are mapped for some rules and not yet for all.
</Callout>

## One configuration

Matching another tool was the test. With it passed, the style guide, the spelling, the terminology, and the markup rules all live in one `.vale.ini`. One set of comments switches a rule off, and one list of alerts shows up in the editor and in CI.

It also means the rules are yours to change. A team that wants headings no deeper than three levels, or a blank line before every table but not after, writes a few lines of YAML against the same scopes the package uses.

The block scopes and their counts work in the other formats Vale reads, including AsciiDoc and reStructuredText. The spans a block contains are read from Markdown today, and the other formats are next.
