---
title: 'Holding vale.sh to its own voice'
description: 'A reader said vale.sh was full of AI-sounding prose. We linted the site with its own config, then built a style from the way the site was written in 2022 and held the copy to it.'
date: '2026-12-20'
draft: false
tags: ['tutorials', 'agents']
imageAlt: "The voice builder's table, comparing how often the 2022 site and the 2026 site use contractions, colons, and the first person."
---

On December 14, a reader wrote that it was "not very reassuring" that the website of a tool meant to fix AI-sounding prose was "ridden with claudisms," and the comment drew three replies.

The reader had a point. The documentation and the blog on vale.sh were already checked with the `ai-tells` and `Modelese` packages, but the pages around them (the home page, the feature pages, and the tools) never were.

In this post, we're going to fix that with Vale itself: first by linting the site through its own `.vale.ini`, and then by building a style from the way the site was written before language models existed.

## Linting the built site

The site is built with SvelteKit, and most of its copy isn't in a place Vale can read. A heading is often a property of a component (`title="..."`), and a list of features is often an array in a TypeScript file.

The problem is that Vale reads a `.svelte` file as HTML, which leaves the properties out, and a `.ts` file as code, which leaves the strings out. The only place that has all of the copy, in the order a reader gets it, is the built site.

This means that, instead of the sources, we lint the `build/` directory. Most of what the build writes is generated from data (one page per guide, adopter, package, and post), and those directories are skipped with `IgnoredPaths`:

```ini
IgnoredPaths = build/{_app,adopters,blog,explorer,guides}/**, build/{blog,posts}.html, build/*.md, build/google*.html

[build/*.html]
BasedOnStyles = ai-tells, Modelese
```

The section turns off the same rules that the documentation's section does (the ones that report the documentation written in 2019 as often as the documentation written today). The check itself is a `package.json` script, `pnpm run lint:copy`, which we run after `pnpm run build`.

When we ran it for the first time, it reported 514 errors on 41 pages. The most common were three-item lists (117 of them), stacks of nouns (44), the word `ships` (43), and a count announced before the things it counts (26), such as "Seven readability scores."

The headings were worse than the totals suggest. The feature page for scripts, for example, had sections called "Grammar, not spelling," "The page, already read," and "Numbers, not only matches."

## Building a voice from the old site

Removing the errors makes the copy less like a model's, but it doesn't tell us what the copy should sound like instead. The [voice builder](https://github.com/vale-cli/agent-tools/tree/main/skills/voice) was written for exactly this problem: it compares a corpus of someone's writing with a contrast (writing that lacks the voice) and reports the habits that set the two apart.

For the corpus, we went back to the `master` branch of the vale.sh repository. Its last commit before ChatGPT was released (on November 30, 2022) is from October 28, and its documentation is the site's own writing from before language models: 11 pages and 7,766 words, after we dropped the pages under 100 words.

For the contrast, we used the 36 pages that had just failed the lint. When we ran the builder's `mine` command on the two directories, we got the following table (cut down to the five rows with a verdict, out of 29):

```console
$ sh skills/voice/scripts/voice.sh mine corpus contrast
Per 1,000 words:

Rule               corpus  contrast   verdict
Colon                 1.7       7.8   consider a ban: rare in the corpus
Contracted           11.5       3.5   require: far more common in the corpus
FirstPerson             0       1.3   ban: the corpus never does this
Parenthetical        12.2       3.4   require: far more common in the corpus
Uncontracted          0.6       3.7   ban: the corpus does the opposite
```

As you can see above, the 2022 site used contractions three times as often, used a colon inside a sentence about a fifth as often, and never said "I." It also put its asides in parentheses, at almost four times the rate of the new copy.

We kept all four habits and wrote them as a style called `Site`, in `.github/styles/Site/`. `Contractions`, `Colon`, and `FirstPerson` are warnings, while `Parentheses` is a suggestion, since the most it can do is ask for a minimum on each page.

The builder can also write four measures (reading ease, sentence length, paragraph length, and long words) as `metric` rules. We left them out because a page on the site is mostly short labels, buttons, and cards, each of which counts as a sentence, and the corpus's range for sentence length came out as 2.7 to 22.3 words.

## Our habits before the models

The builder's `conflicts` command lists the rules in a project that report the corpus itself, so that they can be turned off for the files written in that voice. Ours reported that the 2022 writing used 18 em dashes and 7 three-item lists.

In other words, some of what readers now call AI habits were our habits first. We left those rules on anyway, since a reader can't tell our habits from a model's, and the reader's impression is what the comment was about.

## The result

The copy was rewritten against both the packages and the new style, one page at a time. A rewrite had to keep every fact, number, and command, and it couldn't trade one habit for another (an em dash for a semicolon, for instance).

A few of the headings from the scripts page show the difference:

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
✖ 121 errors, 220 warnings and 0 suggestions in 37 files.
```

Most of the errors that are left come from text we don't write on these pages. Of the 65 different errors, 57 are in excerpts of blog posts, in descriptions that come from the packages and adopters themselves, or in labels that only match when the text of two separate elements runs together.

The warnings are mostly colons in labels (such as "Downloads:" on the page about sponsoring Vale) and questions in the reader's voice ("Can I count the characters in a Word document or PDF?"), which we decided to keep.

## Conclusion

Like the documentation and the blog, the site's copy is now checked by the same `.vale.ini`, against a voice measured from the site's own earlier writing.

If you'd like to do the same for your own site, the voice builder is part of the [Vale plugin](https://github.com/vale-cli/agent-tools), and the `Site` style is in the [vale.sh repository](https://github.com/vale-cli/vale.sh/tree/svelte/.github/styles/Site).

If you run into any problems, please [open an issue](https://github.com/vale-cli/vale/issues/new/choose) on GitHub.
