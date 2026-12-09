---
title: 'How Mastra tuned AI-writing rules for technical docs'
description: "Mastra checks 1,165 docs pages against AI-sounding prose. It rewrote 15 of a package's rules so they catch the cliché and pass the technical term, and it wrote down the reason for every rule it left out."
date: '2026-12-09'
draft: false
tags: ['case-studies', 'adopters']
brand: 'Mastra'
figure: '15 rules rewritten'
figureLabel: 'to catch AI clichés in 1,165 docs pages without flagging technical terms'
image: '/blog/brand/case-study-mastra.png'
imageAlt: 'The Mastra mark over the pattern of the AI and machine learning sector.'
---

This is the fifth post in a series that explains one team's Vale setup end to end: what it lints, the rules it wrote, how it runs, and which parts you can copy. Every file quoted is public, and each section links to it.

[Mastra](https://github.com/mastra-ai/mastra) is a TypeScript framework for building AI agents, with about thirty thousand stars. Its docs are in the same repository, and they come to 1,165 MDX pages of guides, integrations, and API reference.

A project like this one has a particular problem.

Agents write a share of its docs (the repository has an `AGENTS.md` for the docs alone), and its readers are quick to notice prose that sounds generated.

In July 2026, Mastra added `ai-tells`, a community package of more than a hundred rules for the phrases and structures that models overuse.

The pull request was careful about the order of the work: "In a follow-up PR the violations will be fixed and we then can run this as part of the docs CI."

The problem is that a rule written for essays doesn't always suit an API reference. In reference docs, a field really does hold a value, a token really is validated, and "for example" is the plainest way to introduce an example.

In this post, we're going to look at how Mastra made the package fit: which rules it switched off, how it recorded the reasons, and what it wrote in their place.

## Every disabled rule has a reason

The config applies seven styles to the docs, and three of them are Mastra's own:

```ini
BasedOnStyles = Vale, write-good, write-good-overrides, Mastra, signs-of-ai-writing, ai-tells, ai-tells-overrides
```

Below that line, the config switches off 46 `ai-tells` rules and six `write-good` rules. The comment that opens the list sets a rule for the rest of the file:

```ini
# Disabled rules. Each comment gives the reason, so a `NO` here never reads as
# a rule silenced to get a build through. Counts are what the rule would flag
# across the docs as of November 2026.
```

The comments keep that promise, which means that a reader can see what each rule would have cost. Here are the first three:

```ini
# Technical writing needs "is" and "are" to define things (10,800 hits).
write-good.E-Prime = NO
# Passive voice is often right in reference docs: "the token is validated" (5,100 hits).
write-good.Passive = NO
# Flags plain technical verbs like "modify", "satisfy", and "authorize" (1,400 hits).
write-good.TooWordy = NO
```

A count does two jobs here.

It shows that the rule was run before it was judged, and it tells the next maintainer how much work it would be to turn the rule back on.

Some comments go further and explain the false positive itself. The `So` rule is off because it "treats every line start as a sentence start, so it flags wrapped lines that begin with 'so' and domains like latitude.so", and the comment ends with the result: "All 3 hits were false."

The same care applies to the `ai-tells` rules. One group is off because each rule "flags normal API description", and the comment lists the phrases that prove it: `holds the parsed value`, `names the field`, `a single instance`, `the response shape`, and `owns the agent loop`.

Sources: [docs/.vale.ini](https://github.com/mastra-ai/mastra/blob/HEAD/docs/.vale.ini), [pull request #19494](https://github.com/mastra-ai/mastra/pull/19494).

## Narrower rules instead of no rules

Switching a rule off loses the cliché along with the false positive. For 15 of the 46 rules, Mastra kept the check and rewrote the pattern, in a style of its own called `ai-tells-overrides`.

The package's rule about the verb "carry" is a good example.

Data is carried all the time in technical prose, which means that the replacement can only match the figurative uses:

```yaml
extends: existence
message: "Replace '%s' with the specific meaning, consequence, or responsibility."
level: error
nonword: true
ignorecase: true
tokens:
  - '\bcarr(?:y|ies|ied|ying) (?:significant |real |extra |added |considerable |serious |enormous |heavy )?(?:weight|significance|meaning|implications?|connotations?|baggage|risks?|consequences|urgency|stigma)\b'
  - '\bcarr(?:y|ies|ied|ying) (?:the same|as much|more|less|little|no|equal) weight\b'
```

As you can see above, `the request carries a token` passes, and `this choice carries real weight` doesn't.

The style has a README, and it states the policy that the patterns follow. Three of its lines explain most of the design:

- "Allow state, lifetime, data flow, precedence, and range terminology."
- "Prefer specific phrase patterns over open-ended subject or object matches."
- "Do not assume a matched phrase proves AI authorship. Messages describe an editorial concern instead."

The last line is one that any team could copy.

A message that says "this sounds like AI" starts an argument, while a message that asks for "the specific meaning, consequence, or responsibility" tells the writer what to do next.

The levels follow the same thinking. Eleven of the override rules are errors, and the four that judge repetition and framing are suggestions, because (in the README's words) subjective checks are "advisory" and shouldn't fail a build.

The `write-good` package got the same treatment, in a smaller way.

Mastra's copy of the `Weasel` rule drops words such as "several", "usually", and "mostly", and its comment says why: "they describe real behavior or frequency, and replacing them either loses information or invents false precision."

There's one practical detail that makes all of this possible. A package's folder is overwritten by `vale sync`, so the replacements are kept in separate folders that aren't listed under `Packages`, and each README warns against turning an upstream rule back on beside its replacement.

Sources: [the override rules](https://github.com/mastra-ai/mastra/tree/HEAD/docs/styles/ai-tells-overrides), [FigurativeCarries.yml](https://github.com/mastra-ai/mastra/blob/HEAD/docs/styles/ai-tells-overrides/FigurativeCarries.yml), [the write-good overrides](https://github.com/mastra-ai/mastra/tree/HEAD/docs/styles/write-good-overrides), [pull request #23415](https://github.com/mastra-ai/mastra/pull/23415).

## Fifteen house rules, all errors

The `Mastra` style is the team's own writing guide as patterns: fifteen rules, and every one of them is an error.

They cover the habits a docs team argues about once and then wants settled, such as "click" (the rule asks for "select"), first person, and words that assume the reader's skill:

```yaml
extends: existence
message: "Avoid language that assumes proficiency level ('%s'). It can alienate learners."
level: error
ignorecase: true
tokens:
  - '\beasy\b'
  - '\beasily\b'
  - '\bsimple\b'
  - '\bsimply\b'
  - '\bjust\b'
```

A rule this strict will be wrong on some pages, and the config handles that page by page. Each exception is a section with one or two files in it and a comment that gives the reason:

```ini
# "Simple Auth" is the name of a Mastra auth provider.
[**/src/content/en/{docs/auth/simple-auth.mdx,docs/auth/overview.mdx,docs/license.mdx,docs/studio/auth.mdx}]
Mastra.AvoidProficiency = NO

# `browser_click` and the browser tools act on a page; "select" would be inaccurate.
[**/src/content/en/reference/browser/agent-browser.mdx]
Mastra.AvoidClick = NO
```

There are seven of these sections, and they read like a list of decisions. The rule stays an error everywhere else, because each exception is written down for its own pages only.

Generated pages are handled differently. The API reference is generated from an OpenAPI document. For that reason, the config ignores those files and tells the writer where the fix belongs: "Fix findings at the source, not here."

Sources: [the Mastra style](https://github.com/mastra-ai/mastra/tree/HEAD/docs/styles/Mastra), [AvoidProficiency.yml](https://github.com/mastra-ai/mastra/blob/HEAD/docs/styles/Mastra/AvoidProficiency.yml).

## How it runs

Locally, Vale is one part of a single command. `pnpm check` runs the frontmatter, sidebar, link, formatting, and redirect checks along with Vale, and it reports every finding in one format.

The instructions for agents point at that command too. The docs `AGENTS.md` says: "After editing docs, run `pnpm check <changed .mdx files>` from `docs/` and fix every error."

In CI, the `Lint Docs` workflow runs Vale on the MDX files a pull request changes, and only errors fail the job:

```bash
vale --config=.vale-ci.ini --minAlertLevel=error --output=line "${files[@]}"
```

The workflow doesn't use the Vale action, and a comment in the file explains the decision.

The action reports through Reviewdog, which downloads the pull request's diff, and GitHub rejects that request "on diffs larger than 20,000 lines".

The Vale version is set in one place.

A three-line module exports it, and its comment lists the readers: "the local download, `pnpm check`, and the docs CI workflow all read it from here."

The tuning itself is tested, which is the part we'd most like other teams to copy. The pull request that added the overrides also added "34 regression tests covering accepted technical wording, retained detections, advisory severity, and suppression of duplicate upstream alerts."

In other words, a sentence that should pass is a test case, and so is a cliché that should still be caught. The next update of the package can't quietly undo the work.

Sources: [lint-docs.yml](https://github.com/mastra-ai/mastra/blob/HEAD/.github/workflows/lint-docs.yml), [docs/AGENTS.md](https://github.com/mastra-ai/mastra/blob/HEAD/docs/AGENTS.md), [version.mjs](https://github.com/mastra-ai/mastra/blob/HEAD/docs/scripts/vale/version.mjs).

## Key points

- **Run a rule before judging it.** A hit count beside a disabled rule shows the decision was measured, and it prices turning the rule back on.
- **Write the reason next to the `NO`.** Mastra's config says it plainly: a disabled rule should never read "as a rule silenced to get a build through".
- **Narrow a rule before dropping it.** Fifteen broad rules became fifteen specific ones, so the cliché is still caught and the technical term passes.
- **Keep replacements out of the package's folder.** `vale sync` overwrites a package, so project-owned rules need a folder of their own.
- **Make subjective checks suggestions.** A pattern can decide "click"; it can't decide whether a paragraph repeats itself.
- **Describe the edit the writer should make.** A message about an editorial concern gets a better fix than one that says the text sounds generated.
- **Test the tuning.** Sentences that should pass and phrases that should fail both belong in a regression test.

You can find Mastra on the [adopters page](/adopters) under AI & machine learning, with a link to this config.
