---
title: 'Keeping our voice when a model writes the copy'
description: 'More and more writing is going to be drafted by models. We compared how vale.sh was written in 2022, from 2023 to 2025, and by Claude in 2026, then used our Vale config to keep the copy in the oldest voice.'
date: '2026-12-20'
draft: false
tags: ['tutorials', 'agents']
motif: 'voice'
imageAlt: 'A table of contractions, spelled-out forms, colons, and the first person per 1,000 words, in the 2022 docs, the 2026 copy, and the copy now.'
---

<script>
  import VoiceCheck from '$lib/components/blog/VoiceCheck.svelte';
</script>

Earlier this year, Anthropic gave us six months of Claude Max (its highest plan) through its program for open-source maintainers.

Much of the copy on vale.sh (the home page, the feature pages, and the tools) was written with it, and the documentation and the blog were the only parts that Vale checked.

The posts on this blog are written by me. The rest of the site's copy is drafted with Claude, and each of those pages now says so at the bottom, with a link to this post.

The problem is that the copy didn't sound like the rest of the site, or like us. For a tool that's meant to keep a project's writing in one voice, that's a hard thing to explain.

We don't think the answer is to stop using a model. More and more writing (documentation, release notes, and websites like this one) is going to be drafted by a model, and ours will be too.

The pages of a site should sound like each other, and like the people who make it. This means that the voice has to be written down somewhere a model's drafts can be checked against it.

In this post, we're going to look at how the site was written in 2022, how that changed from 2023 to 2025, and how Claude wrote it in 2026. Then we'll use our own `.vale.ini` to keep the copy in the oldest of the three voices.

## Three versions of the same site

For the first version, we went back to the `master` branch of the vale.sh repository. Its last commit before ChatGPT was released (on November 30, 2022) is from October 28.

The documentation on that branch is the site's own writing from that time. We took all of it (the guides, the pages on each command-line option, and the rule explorer), which came to 39 pages and 9,146 words.

In November 2024, the documentation moved into the current site, and it kept changing through 2025. Much of it was the 2022 text, carried over. When we set aside each paragraph that's at least 60% similar to one from 2022, we're left with 49 pages and 6,290 words written in those three years.

The third version is the site's copy as it was before this work (36 built pages, most of them drafted with Claude in 2026).

The difference is easy to hear in a single point that the site has made in each version. Here's the overview page from 2022:

> Vale is none of that—it wasn't designed to be, and it doesn't try to be.

Here's the same point in the 2024 version of the documentation:

<!-- vale off -->

> Before getting into the details of what makes Vale useful, there's one point that needs clarification: **Vale is not a general-purpose writing aid**.

<!-- vale on -->

The 2022 sentence is short and contracted. The 2024 one announces its point, introduces it with a colon, and spells out `is not`.

## What changed, and when

To turn that impression into numbers, we used the [voice builder](https://github.com/vale-cli/agent-tools/tree/main/skills/voice). Its `mine` command compares a corpus of someone's writing with a contrast (writing that lacks the voice) and reports how often each of 29 habits turns up in both.

We ran it twice (2022 against 2023–2025, and 2023–2025 against 2026), which gives the rate of each habit in all three versions. Here are the ones that moved the most, per 1,000 words:

| Habit                            | 2022 | 2023–2025 | 2026 |
| -------------------------------- | ---: | --------: | ---: |
| Contractions                     | 11.3 |       6.4 |  3.5 |
| `do not`, `it is`, and so on     |  1.0 |       3.2 |  3.7 |
| A colon inside a sentence        |  1.5 |       3.0 |  7.8 |
| An aside in parentheses          | 11.7 |      10.2 |  3.4 |
| The first person ("I")           |    0 |       0.2 |  1.3 |
| A list with a comma before "and" |  5.6 |       4.0 | 10.1 |
| A question                       |  0.8 |       0.4 |  2.3 |
| A number written as a numeral    |  1.2 |       0.4 |  3.1 |
| An em dash                       |  3.5 |       1.3 |  2.6 |

Some of the change came before any model wrote for us. From 2022 to 2025, the docs lost almost half of their contractions, tripled the forms they spelled out in full (`do not` instead of `don't`), and doubled their colons.

The rest arrived with Claude. Colons, lists, questions, and the first person all jumped in 2026, and the asides in parentheses (which had held steady through 2025) fell to a third of their old rate.

The first caveat is that the first two versions are documentation, while the third is the copy on a website (headings, cards, and frequently asked questions), so some of the difference is the kind of writing.

The second is that the 2023–2025 pages include changes from contributors, and we can't say whether any of them were drafted with a model.

This is why we built the voice from 2022 alone. By 2025, the docs had already moved part of the way toward the 2026 copy.

## How Claude wrote in 2026

Our first try was the `ai-tells` and `Modelese` packages, which report the habits of model-written prose. They found plenty in the copy, but they also found plenty in our 2022 docs (more on that below), so they couldn't tell us whether a page sounded like us.

The table above is a better guide, since it compares the copy with our own writing. Next to the 2022 docs, the 2026 copy spelled out `is not` and `does not`, joined its sentences with colons, and rarely put an aside in parentheses.

The first two of those show up in one sentence from the page about speed, which we've put above the sentence it was rewritten as:

<!-- vale off -->

> Vale parses all three of these formats itself, so format is not what separates these runs:

<!-- vale on -->

> Vale parses all three of these formats itself, and the format doesn't explain the difference between these runs.

The first version spells out `is not` and ends on a colon (the list that followed has become two plain sentences).

The colon was the habit we ran into most. Claude often used one to join two sentences, as it did on the page for adopters:

<!-- vale off -->

> Pick a sector or a chip, or search, to open the cards: each one carries the team's context and links to the files in its repo.

<!-- vale on -->

> Pick a sector or a chip, or search, to open the cards. Each one gives the team's context and links to the files in its repo.

The copy also said "I" in places the 2022 docs never did. The page about sponsoring Vale is the exception, since it's written in Joseph's own words.

In all, the 36 pages had 282 colons, 162 forms spelled out in full, and 37 uses of the first person outside that page.

The check below uses three of the rules the site runs now (from the `Site` style we describe in the next section), and it runs in your browser. Pick one of the site's sentences (from 2022 or 2026), or type your own:

<VoiceCheck caption="The 2026 samples are the site's copy before the rewrite, and the 2022 samples are from the documentation." />

## Building a style from 2022

When we ran the builder's `mine` command on the 2022 docs and the 2026 copy, we got the following table (cut down to the five rows with a verdict, out of 29):

```console
$ sh skills/voice/scripts/voice.sh mine corpus contrast
Per 1,000 words:

Rule               corpus  contrast   verdict
Colon                 1.5       7.8   consider a ban: rare in the corpus
Contracted           11.3       3.5   require: far more common in the corpus
FirstPerson             0       1.3   ban: the corpus never does this
Parenthetical        11.7       3.4   require: far more common in the corpus
Uncontracted            1       3.7   ban: the corpus does the opposite
```

We kept all four habits and wrote them as a style called `Site`, in `.github/styles/Site/`. `Contractions`, `Colon`, and `FirstPerson` are warnings, while `Parentheses` is a suggestion, since the most it can do is ask for at least one on each page.

The builder can also write four measures (reading ease, sentence length, paragraph length, and long words) as `metric` rules. We left them out because a page on the site is mostly short labels, buttons, and cards, each of which counts as a sentence.

## Holding the copy to the old voice

The site is built with SvelteKit, and most of its copy isn't in a place Vale can read. A heading is often a property of a component (`title="..."`), and a list of features is often an array in a TypeScript file.

The problem is that Vale reads a `.svelte` file as HTML, which leaves the properties out, and a `.ts` file as code, which leaves the strings out. The only place that has all of the copy, in the order it appears on the page, is the built site.

This means that, instead of the sources, we lint the `build/` directory. Most of what the build writes is generated from data (one page per guide, adopter, package, and post), and those pages are skipped with `IgnoredPaths`:

```ini
IgnoredPaths = build/{_app,adopters,blog,explorer,guides}/**, build/{blog,explorer,library,posts}.html, build/*.md, build/google*.html

[build/*.html]
BasedOnStyles = Site
```

The check itself is a `package.json` script, `pnpm run lint:copy`, which we run after `pnpm run build`. When we ran it for the first time (with `ai-tells` and `Modelese`, before `Site` existed), it reported 514 errors on 41 pages.

## Our habits before the models

The builder's `conflicts` command lists the rules in a project that report the corpus itself. When we ran it with `ai-tells` and `Modelese` turned on, it reported 18 em dashes and 7 three-item lists in the 2022 docs.

The table above says the same thing: the 2022 docs used em dashes more often than the 2026 copy did, and the sentence from the overview page is one of them.

In other words, some of what people now call AI habits were our habits first. A package of AI tells describes writing to avoid, and it would hold the site to a voice that isn't ours (it reports our own 2022 docs, after all).

This is why we turned the packages off for the site's copy and checked it with `Site` alone. It compares the copy to how we wrote in 2022, whoever drafted it.

## The result

The copy was rewritten (with Claude again, this time held to the config) one page at a time. A rewrite had to keep every fact, number, and command, and it couldn't trade one habit for another (an em dash for a semicolon, for instance).

A few of the headings from the page for scripts show the difference:

| Before                            | After                       |
| --------------------------------- | --------------------------- |
| Grammar, not spelling             | Scripts can check grammar   |
| The page, already read            | Scripts get the parsed page |
| Numbers, not only matches         | Scripts can measure text    |
| Four rules no pattern could write | Example run                 |

When we run the same command now, we get the following:

```console
$ pnpm run lint:copy
...
✖ 0 errors, 483 warnings and 0 suggestions in 46 files.
```

Of the 483 warnings, 142 come from a fifth rule that we added after the rewrite (more on that below). The rest are 200 colons, 99 forms spelled out in full, and 42 uses of the first person. The lint covers 46 pages now, instead of the 36 we started with, which means that these counts can't be compared with the earlier ones directly.

Many of the colons are in labels (such as "Downloads:" on the page about sponsoring Vale), and most of the first person is in the questions of the FAQs ("Can I count the characters in a Word document or PDF?"). We decided to keep both.

## Did the voice come back?

The warnings are one way to measure the rewrite. The other is to run the voice builder again, on the 46 pages as they are now (the rates are per 1,000 words, so they can be compared with the ones from before):

| Habit                            | 2022 | 2026, before | 2026, after |
| -------------------------------- | ---: | -----------: | ----------: |
| Contractions                     | 11.3 |          3.5 |         5.7 |
| `do not`, `it is`, and so on     |  1.0 |          3.7 |         1.6 |
| A colon inside a sentence        |  1.5 |          7.8 |         3.9 |
| An aside in parentheses          | 11.7 |          3.4 |         3.3 |
| The first person ("I")           |    0 |          1.3 |         1.0 |
| A list with a comma before "and" |  5.6 |         10.1 |         8.7 |
| A question                       |  0.8 |          2.3 |         2.3 |

The habits that `Site` reports as warnings moved toward 2022. The forms spelled out in full are most of the way back to their old rate, the contractions went up by more than half, and the colons were cut in half.

The rest barely moved, and for reasons in the config itself. `Parentheses` is only a suggestion, the first person is allowed on the page about sponsoring Vale (and in the questions of the FAQs), and `Site` doesn't check lists or questions at all.

On its own, the config doesn't change how Claude writes. It reports what a draft does, and the draft is rewritten until the report is clean, which is why the habits it only suggests (or doesn't check at all) are the ones that stayed.

## A fifth rule, written as a script

After the rewrite, there were still lines on the site that didn't sound like us, and `Site` had nothing to say about them. Here are two from the home page:

<!-- vale off -->

> Your assistant writes the docs. Something should check them.

> Most rules are a pattern. A script rule is code.

<!-- vale on -->

There's no colon, first person, or missing contraction in either one. The problem is the rhythm (two short sentences in a row, with the second one answering the first), and `ai-tells` and `Modelese` don't report it in these lines either.

A pattern isn't a good fit for this, since a rule has to know where each sentence ends and how many words are in it. This is where [scripts](/features/scripts) come into play. We added one to `Site`, called `ShortPairs`, that asks Vale for the sentences in a block and counts the words in each one:

```yaml
extends: script
message: 'Join these sentences, since both are %s words or fewer.'
level: warning
scope: text
params:
  limit: 8
setup: |
  vale := import("vale")
  text := import("text")
script: |
  matches := []
  before := undefined
  for s in vale.sentences(scope) {
    n := len(vale.words(s.text))
    // A label, a question, or a two-word sentence isn't counted.
    short := n > 2 && n <= limit && text.has_suffix(text.trim_space(s.text), ".")
    if short && before != undefined {
      matches = append(matches, {begin: before.begin, end: s.end, args: [string(limit)]})
    }
    before = short ? s : undefined
  }
```

When we run it on the 2022 docs, it reports a single pair in all 39 pages. On the site, it reports 142 of them on 26 pages, even with the home page and the page for agents already rewritten (some of the 142 are sample text and labels, which we'll leave alone).

The first line is now the following:

> Enforce your style on what an agent writes

The second one is no longer on the home page, but the [press page](/press) makes the same point with an aside borrowed from the 2022 docs (which introduced Tengo as "a Go-like scripting language"):

> A Vale rule can be a script, written in Tengo (a Go-like scripting language), with access to the page’s sections, links, sentences, and parts of speech.

## Using it with an agent

The [agent-tools](https://github.com/vale-cli/agent-tools) plugin closes that loop for [Voices](/blog/voices): its hook lints each file the moment Claude writes it, and hands Vale's report back in the same turn. The problem is that the site's copy isn't in Markdown. The plugin's hook skips a `.svelte` file, and it only reads the comments in a `.ts` file.

To fix that, we wrote `script/copy.mjs`. It takes the copy out of a source file (the text of each element, each property that reads as prose, and each string in a script), lints it with the same section of `.vale.ini` as the built site, and maps each alert back to the line it came from.

A project hook in `.claude/settings.json` runs it after each edit. Here's what it hands back for the 2026 version of the page for adopters:

```
Vale reports 1 alert(s) at warning level or above in this file's copy:
  line 297: Site.Colon [warning] — Use a period or a plain sentence in place of the colon.

Rewrite each one in the site's voice before moving on, keeping the markup and the facts. Leave one only where the copy is meant to read that way (a label colon, or a question in the reader’s voice). Do not disable a rule to clear one.
```

Claude repairs against those lines before the turn ends, and the hook checks the file again. The version on the page now is the repaired one, and the hook has nothing to say about it.

This is the way the config changes how Claude writes. The first draft still has the habits, but the one you read doesn't, because the report comes back while there's still time to fix it.

Outside an agent, it's one command, with an exit code that fails on a warning (the suggestions are listed, but they don't fail it):

```console
$ node script/copy.mjs src/lib/components/landing/AdopterExplorer.svelte
src/lib/components/landing/AdopterExplorer.svelte:185:Site.Parentheses:suggestion:Put an aside or a qualification in parentheses where a sentence has one.
src/lib/components/landing/AdopterExplorer.svelte:297:Site.Colon:warning:Use a period or a plain sentence in place of the colon.
$ echo $?
1
```

## Conclusion

A model will keep drafting the copy on vale.sh, and we expect the same is true of most documentation in the next few years. The difference is that our voice is now in the same `.vale.ini` that checks the docs and the blog, measured from the site's own writing from before language models.

The three versions also show that a voice can drift without any help from a model. A style built from the writing you want to keep sounding like (your best docs, or your founder's posts) catches both kinds of drift, whether a person or a model wrote the draft.

If you'd like to do the same for your own site, the voice builder is part of the [Vale plugin](https://github.com/vale-cli/agent-tools), and the `Site` style is in the [vale.sh repository](https://github.com/vale-cli/vale.sh/tree/svelte/.github/styles/Site).

If you run into any problems, please [open an issue](https://github.com/vale-cli/vale/issues/new/choose) on GitHub.
