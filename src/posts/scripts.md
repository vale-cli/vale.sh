---
title: 'Rules that are programs'
description: 'Script rules in Vale v3.32.0 have a setup that runs once, patterns over tokens, the links and sections a page writes, the project vocabulary, and modules that styles share between their rules.'
date: '2026-12-15'
release: 'v3.32.0'
draft: false
tags: ['tutorials', 'releases']
motif: 'script'
imageAlt: "A rule's setup with a two-part token pattern, and the alert it raises: write 'an' before 'hour'."
---

The v3.32.0 release of Vale completes the update to `script` rules that began in v3.31.0: a setup that runs once, patterns over tokens, a page's links and sections, the project's vocabulary, and modules shared with the rest of a style.

Until now, a script was the last resort: the extension point you used when no other could express the rule, at a cost you paid on every block of every file.

To see what has changed, we're going to write a small style called `House` and improve it throughout this article.

## A rule a pattern can't write

Our first rule checks the article before a word: "a hour" should be "an hour," and "an unique" should be "a unique."

The choice goes by sound, not by spelling, so a regular expression can only list the cases. A script can keep a table of the exceptions and work the rest out:

```yaml
# styles/House/Article.yml
extends: script
message: "Write '%s' before '%s'."
level: error
scope: text
script: |
  text := import("text")
  sounds := {hour: true, honest: true, unique: false, user: false}
  matches := []
  words := text.re_find("[A-Za-z]+", scope, -1)
  for i := 0; i + 1 < len(words); i++ {
    art := text.to_lower(words[i][0].text)
    next := text.to_lower(words[i+1][0].text)
    if art != "a" && art != "an" { continue }
    vowel := sounds[next]
    if is_undefined(vowel) { vowel = text.contains("aeiou", next[:1]) }
    want := vowel ? "an" : "a"
    if art != want {
      matches = append(matches, {begin: words[i][0].begin, end: words[i][0].end, fix: want, args: [want, next]})
    }
  }
```

Two of the keys on a match arrived in v3.31.0. `args` fills each `%s` of the rule's message (in place of the matched text), and `fix` is the replacement an editor offers.

We'll run it on a short page with a few mistakes in it:

```markdown
# Setup

Open a terminal and wait a hour for the first sync. Each run needs an unique
token, which a user gets from [the dashboard][dash].

Read [the reference][api] for an example of a honest mistake.

[dash]: https://example.com/dashboard
[old]: https://example.com/v1
```

When we run Vale on this page, we get the three alerts we expect:

```console
$ vale guide.md

 guide.md
 3:26  error  Write 'an' before 'hour'.    House.Article
 3:68  error  Write 'a' before 'unique'.   House.Article
 6:45  error  Write 'an' before 'honest'.  House.Article

✖ 3 errors, 0 warnings and 0 suggestions in 1 file.
```

The rule works, but it repeats all of its preparation on every block: it imports a module and builds the table before splitting the text into words. The next rule that needs words will then split exactly the same text again.

## A module for the style

We'll start by moving the part that other rules will want into a module. A module is a `.tengo` file inside the style, and a rule imports it by its place under the `StylesPath`:

```go
// styles/House/lib/words.tengo
text := import("text")
vale := import("vale")

sounds := {hour: true, honest: true, unique: false, user: false}

read := func(s) {
  toks := []
  for m in text.re_find("[A-Za-z]+", s, -1) {
    w := text.to_lower(m[0].text)
    vowel := sounds[w]
    if is_undefined(vowel) { vowel = text.contains("aeiou", w[:1]) }
    toks = append(toks, {t: w, vowel: vowel, begin: m[0].begin, end: m[0].end})
  }
  return toks
}

export {
  tokens: func(s) {
    toks := vale.kept("words", s)
    if is_undefined(toks) { toks = vale.keep("words", s, read(s)) }
    return toks
  }
}
```

A token here is a map of whatever we decide to put in it. Ours holds the word in lowercase and its start and end, along with a flag for a vowel sound.

The calls at the bottom stop the repeated work. `vale.keep` leaves a value for the rules that read the same text after this one, and `vale.kept` reads it back, so a block is split into words once however many rules ask for them.

A module that more than one style needs goes under `config/scripts` in the `StylesPath` instead (new in v3.32.0), and any rule imports it from there: `import("config/scripts/words")`.

## Setup, and a pattern

Now we can write the rule again. The `setup` key holds the part that doesn't change from block to block, and Vale runs it once:

```yaml
# styles/House/Article.yml
extends: script
message: "Write '%s' before '%s'."
level: error
scope: text
setup: |
  vale := import("vale")
  words := import("House/lib/words")
  wrong := vale.pattern(["first", [
    ["seq", [["is", "t", "a"], ["is", "vowel", true]]],
    ["seq", [["is", "t", "an"], ["is", "vowel", false]]]
  ]])
script: |
  toks := words.tokens(scope)
  matches := []
  for m in vale.finder(toks, wrong, 0, len(toks))() {
    art := toks[m[0]]
    next := toks[m[0]+1]
    want := next.vowel ? "an" : "a"
    matches = append(matches, {begin: art.begin, end: art.end, fix: want, args: [want, next.t]})
  }
```

The loop over pairs of words is gone, and a pattern has taken its place. A pattern is a list headed by its kind: `seq` matches each of its parts in turn, `first` takes the first of its parts that matches, and `is` asks one token for the value of a field.

The pattern is either an "a" followed by a vowel sound or an "an" followed by anything else.

`vale.finder` does the matching inside Vale and returns each match as the tokens where it starts and ends. There are patterns for optional parts, repeats, and "anything but this" (among others), and the [`script` documentation](https://docs.vale.sh/checks/script) lists all of them.

## The page as written

The page we linted has two more mistakes, and neither is in its prose. It uses a link label, `api`, that it never defines, and it defines one, `old`, that nothing uses.

A script on the `raw` scope can now read the page's `links`, `anchors`, and `definitions` by name. This is all the rule we need:

```yaml
# styles/House/Definitions.yml
extends: script
message: "%s '%s'."
level: warning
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

When we run Vale again, both rules report:

```console
$ vale guide.md

 guide.md
 3:26  error    Write 'an' before 'hour'.    House.Article
 3:68  error    Write 'a' before 'unique'.   House.Article
 6:22  warning  Nothing defines 'api'.       House.Definitions
 6:45  error    Write 'an' before 'honest'.  House.Article
 9:2   warning  Nothing uses 'old'.          House.Definitions

✖ 3 errors, 2 warnings and 0 suggestions in 1 file.
```

The script contains nothing specific to Markdown, though, because Vale reads the links as each format writes them. Here is the same kind of mistake in a reStructuredText document:

```rst
Setup
=====

Read `the reference`_ for an example.

.. _dashboard: https://example.com/dashboard
```

The same rule, without a change, reports both problems:

```console
$ vale --output=line guide.rst
guide.rst:4:7:House.Definitions:Nothing defines 'the reference'.
guide.rst:6:5:House.Definitions:Nothing uses 'dashboard'.
```

## Only the prose

A script on `raw` sees everything on the page, front matter and code included. In v3.32.0, a script can also read the page's `sections`, `comments`, `directives`, and `front_matter` by name, and the `vale` module has functions for reading only the prose.

Our next rule reports a heading with almost nothing under it. Here is a page that has two of them, although neither one looks empty:

````markdown
# Install

Download the binary for your platform and put it on your path.

## Configure

```ini
StylesPath = styles
MinAlertLevel = suggestion
```

## Upgrade

<!-- TODO: write this once the installer ships. -->
````

The rule needs to count the words a reader will see, so we have to leave out the code and the comment before we count:

```yaml
# styles/House/Thin.yml
extends: script
message: "'%s' has fewer than 10 words under it."
level: warning
scope: raw
script: |
  vale := import("vale")
  matches := []
  prose := vale.mask(scope, fences, comments)
  for s in sections {
    body := prose[s.all[0]:s.all[1]]
    if s.level > 0 && len(vale.words(body)) < 10 {
      matches = append(matches, {begin: s.begin, end: s.end, args: [s.title]})
    }
  }
```

`vale.mask` writes over the ranges it's given in spaces, so the result is as long as the page and a position in it means the same thing on the page. `vale.words` then splits what's left as Vale itself does.

Each entry in `sections` is one heading, with its `level` and `title` and the range of everything under it, including the headings below it (`all`).

When we run Vale on the page, both sections are reported:

```console
$ vale install.md

 install.md
 5:1   warning  'Configure' has fewer than 10 words under it.  House.Thin
 12:1  warning  'Upgrade' has fewer than 10 words under it.    House.Thin

✖ 0 errors, 2 warnings and 0 suggestions in 1 file.
```

There are functions for sentences, parts of speech, and capitalization as well (`vale.sentences`, `vale.tagged`, and `vale.cased`), and `vale.regex` compiles a pattern in the syntax every other rule uses, with lookarounds and references to an earlier group.

A script also reads the file's [vocabulary](https://docs.vale.sh/keys/vocabularies) as `vocab`, which holds the accepted terms of the project and of any section the file falls under. Passed to `vale.cased` as exceptions, they leave a title's terms in the case Vale.Spelling accepts:

```yaml
# styles/House/Headings.yml
extends: script
message: "Write '%s'."
level: warning
scope: heading
script: |
  vale := import("vale")
  matches := []
  c := vale.cased(scope, "$title", {exceptions: vocab})
  if !c.ok { matches = [{begin: 0, end: len(scope), args: [c.want]}] }
```

With `kubectl` in the project's vocabulary, "Use kubectl to deploy" is reported as "Use kubectl to Deploy," and not as "Use Kubectl to Deploy."

## Testing a script

A rule that depends on a table of exceptions will eventually be wrong about a particular word. We can keep [test cases](/blog/testing-rules) beside it, and `vale test` loads the style's modules as a lint run would:

```yaml
tests:
  - name: goes by the sound
    input: Wait a hour for an unique token.
    want: |
      1:6:House.Article:Write 'an' before 'hour'.
      1:17:House.Article:Write 'a' before 'unique'.
  - name: leaves the right ones alone
    input: An hour is a unit of time.
    want: ''
```

I wrote the second case expecting it to pass, and it didn't:

```console
$ vale test

✗ leaves the right ones alone — output does not match

  from  styles/House/Article.yml

    + 1:12:House.Article:Write 'an' before 'unit'.

    - expected   + actual

  ERROR   1 file — 1 passed, 1 failed
```

The table was missing "unit," which starts with a vowel and sounds like "you." We add `unit: false` to the module and run the cases again:

```console
$ vale test
 SUCCESS  1 file — 2 passed, 0 failed
```

## At scale

A style with a few rules doesn't say much about performance, so we'll finish with one that has hundreds.

[Harper](https://github.com/vale-cli/Harper) is a Vale package that ports the linters of Harper, an open-source grammar checker, into a style of more than 800 rules. Over 200 of them are scripts, because a grammar rule is a pattern over tagged words and not over characters.

Each of those scripts shares one module, which reads a paragraph into tokens with their parts of speech and keeps them with `vale.keep`, so the paragraph is read once for every rule. Each rule builds its pattern once in its `setup` and matches it with `vale.finder`.

Linting a 300 KB Markdown document with the whole style takes about 3 seconds on an Apple M1, and about 6 seconds of CPU time, since Vale runs a block's rules across its cores.

## Conclusion

Script rules started as a way out for the rule nothing else could express. With a setup, modules, patterns, and the page's own structure and prose, they're now a reasonable way to write a whole style.

The [`script` documentation](https://docs.vale.sh/checks/script) covers each of the features above in more detail, including the ones we skipped here.

If you run into any problems using them, please [open an issue](https://github.com/vale-cli/vale/issues/new/choose) on GitHub.
