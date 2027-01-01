---
title: 'One rule for every form of a word'
description: 'How to write a word once in a Vale rule, match every form the dictionary gives it, and do the same in a vocab.yml vocabulary.'
date: '2027-01-01'
release: 'v3.34.0'
draft: false
tags: ['releases', 'tutorials']
motif: 'forms'
imageAlt: 'A single swap, utilize to use, above the three forms it matches and the matching replacement for each.'
---

The v3.34.0 release of Vale includes a much shorter way to write a rule about a word: you name the word once, and Vale takes the rest of its forms from a spelling dictionary.

In order to gain a better understanding of why this matters, we're going to look at an example. Consider the following file, `guide.md`, and a style guide that asks for "use" instead of "utilize":

```md
The worker utilizes a queue. We utilized Redis at first, but utilizing
it for long jobs was slow.

We performed an analysis of the logs. Conducting a review of each job
took an hour.
```

A first attempt at the rule is a `substitution` with a single entry:

```yaml
extends: substitution
message: "Use '%s' instead of '%s'."
level: warning
ignorecase: true
swap:
  utilize: use
```

When we run Vale with this rule, it doesn't find anything:

```text
✔ 0 errors, 0 warnings and 0 suggestions in 1 file.
```

The problem is that our file never says "utilize"; it says "utilizes," "utilized," and "utilizing." The usual solution is to change the key to a regular expression, `utiliz(?:e|es|ed|ing)`, which does find all three:

```text
 guide.md
 1:12  warning  Use 'use' instead of 'utilizes'.   House.Plain
 1:33  warning  Use 'use' instead of 'utilized'.   House.Plain
 1:62  warning  Use 'use' instead of 'utilizing'.  House.Plain
```

As you can see above, though, none of these suggestions is correct. If we accept the second one, our sentence becomes "We use Redis at first."

## Naming the forms

This is where [affix flags](https://docs.vale.sh/checks/substitution#affix-flags) come into play. A Hunspell dictionary (the kind that Vale uses for spell checking) doesn't list every form of a word. It lists the word with a set of single-letter flags, and each flag stands for a rule that builds another form.

In Vale's built-in English dictionary, for example, `D` adds "-ed," `G` adds "-ing," and `S` adds "-s." A rule can use the same flags once its `affix` key is set to that dictionary:

```yaml
extends: substitution
message: "Use '%s' instead of '%s'."
level: warning
ignorecase: true
affix: en_US-web
swap:
  utilize/DGS: use/DGS
```

Since both sides of the entry have flags, Vale pairs the forms that were built the same way:

```text
 guide.md
 1:12  warning  Use 'uses' instead of 'utilizes'.    House.Plain
 1:33  warning  Use 'used' instead of 'utilized'.    House.Plain
 1:62  warning  Use 'using' instead of 'utilizing'.  House.Plain
```

The dictionary already knows which flags a word takes, so wouldn't it be nice if we didn't have to look them up? As of v3.34.0, we can write `*` in their place:

```yaml
swap:
  utilize/*: use/*
```

The `*` stands for every ending that the dictionary gives the word. Prefixes are left out, which means that `use/*` matches "used" and "using" but not "reuse."

## Rules this makes practical

Fixing the suggestions for one verb is useful, but the more interesting part is the kinds of rules that used to be too tedious to write.

### Hidden verbs

Plain-language guides often ask writers to avoid hidden verbs, such as "performed an analysis of" instead of "analyzed." The replacement has to be in the same tense as the original, so our own [PlainLanguage](https://github.com/vale-cli/PlainLanguage) package lists each tense separately: 148 entries for 37 phrases.

A flag can go on one word of a phrase, so a single entry is enough for the regular verbs:

```yaml
extends: substitution
message: "Use '%s' instead of '%s'."
level: warning
ignorecase: true
affix: en_US-web
swap:
  perform/* an analysis of: analyze/*
  conduct/* a review of: review/*
```

Running this on the second paragraph of our example gives us the following:

```text
 guide.md
 4:4   warning  Use 'analyzed' instead of 'performed an analysis of'.  House.HiddenVerbs
 4:39  warning  Use 'reviewing' instead of 'Conducting a review of'.   House.HiddenVerbs
```

### Words to avoid

The same syntax works in an `existence` rule, where there's nothing to suggest. A common example is a rule against telling readers that a task is easy:

```yaml
extends: existence
message: "Don't tell readers that something is '%s'."
level: suggestion
ignorecase: true
affix: en_US-web
tokens:
  - easy/*
  - simple/*
```

This reports "easy," "easier," and "easiest," along with "simpler" and "simplest." It doesn't report "uneasy," which is a different word.

### Languages with more endings

English words only have a few forms, so listing them by hand is an inconvenience. In a language such as German, where an adjective changes with the noun that follows it, maintaining that list for every term quickly becomes impractical.

The `affix` key also accepts the name of your own dictionary. If we save the German `.aff` and `.dic` files as `de_DE` in `<StylesPath>/config/dictionaries`, we can enforce a preferred term (`kostenlos` over `kostenfrei`, both meaning "free of charge") with one entry:

```yaml
extends: substitution
message: "'%s' statt '%s'."
level: error
affix: de_DE
swap:
  kostenfrei/*: kostenlos/*
```

In a test file with four different forms of the word, each suggestion has the ending it needs:

```text
 seite.md
 1:15   error  'kostenlos' statt 'kostenfrei'.      Haus.Begriffe
 1:35   error  'kostenlosen' statt 'kostenfreien'.  Haus.Begriffe
 1:72   error  'kostenlose' statt 'kostenfreie'.    Haus.Begriffe
 1:101  error  'kostenloses' statt 'kostenfreies'.  Haus.Begriffe
```

## The same idea in a vocabulary

A rule isn't the only place where a word has more than one form. The terms in a project's [vocabulary](https://docs.vale.sh/keys/vocabularies) have the same problem, and the YAML format (`vocab.yml`) can solve it.

Consider the following paragraph, which uses a term that isn't in the dictionary (`hypertable`) and one that we'd like to reject (`whitelist`):

```md
Hypertables are split into chunks, and a hypertable's chunks can be
compressed. Internal addresses are whitelisted by default, so you can
connect with Kubectl.
```

We can start with a `vocab.yml` file that lists each term once, stored in `<StylesPath>/config/vocabularies/Docs` and enabled with `Vocab = Docs`:

```yaml
accept:
  - hypertable
  - kubectl
reject:
  - whitelist
```

The capitalized "Kubectl" is reported, as we'd expect, but so is the plural of a term that we just accepted. The rejected term, on the other hand, isn't reported at all:

```text
 notes.md
 1:1   error  Did you really mean 'Hypertables'?   Vale.Spelling
 3:14  error  Use 'kubectl' instead of 'Kubectl'.  Vale.Terms
```

The file has the same problem as our first rule, and it has the same solution. We set `affix` at the top and add flags to the entries that need them:

```yaml
affix: en_US-web
accept:
  - hypertable/SM: ignorecase
  - kubectl
reject:
  - whitelist/*
```

Here, `S` is the plural and `M` is the possessive. We write them out because `*` needs a word that's already in the dictionary, and `hypertable` isn't. Running Vale again, we get the two errors that we wanted:

```text
 notes.md
 2:36  error  Avoid using 'whitelisted'.           Vale.Avoid
 3:14  error  Use 'kubectl' instead of 'Kubectl'.  Vale.Terms
```

The `ignorecase` option is there because a vocabulary also enforces the case of its terms. This is what we want for `kubectl`, but an ordinary noun needs to be capitalized at the start of a sentence.

There are three options in total, and as of v3.34.0 they can be written without braces:

```yaml
accept:
  - Node.js
  - kubectl: nosuggest
  - GitHub: [ignorecase, nosuggest]
  - '[Oo]nboard': regex
```

The `nosuggest` option accepts a term but never offers it as a spelling suggestion, and `regex` reads the entry as a regular expression. Everything else is literal, so the period in `Node.js` is just a period.

If you already have an `accept.txt` or `reject.txt` file, there's no need to convert it: a `vocab.yml` file can sit beside them, and Vale reads all three.

## What to watch for

There are two cases where a dictionary won't do all of the work.

The first is irregular forms. A flag can only change the end of a word, so `make/*` matches "makes" and "making" but not "made." These need an entry of their own:

```yaml
swap:
  make/* a decision: decide/*
  made a decision: decided
```

The same applies to the replacement: "bought" isn't built from "buy," so `purchase/*: buy/*` suggests "buy" for "purchased."

The second is that `*` includes every ending, and some words have more of them than you'd expect. For example, `utilize/*` also matches "utilizer" and "utilizable." When you only want the verb forms, write the individual flags (`utilize/DGS`) instead.

## Conclusion

Affix flags allow a rule to be about a word rather than a list of its spellings, which makes rules shorter and, more importantly, makes their suggestions correct. If you maintain a style with a lot of patterns that end in `(?:s|ed|ing)`, those are a good place to start.

If you run into any problems using affix flags, please [open an issue](https://github.com/vale-cli/vale/issues/new/choose) on GitHub.
