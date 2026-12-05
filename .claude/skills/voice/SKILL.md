---
name: voice
description: Write or revise a vale.sh blog post in the voice of the Medium posts. Use when the user says "in my words", "match the voice", "rewrite this post", or asks for a new post under src/posts.
allowed-tools: Bash(vale *)
---

# Write a post in the voice

## When to use this

A post under `src/posts` needs to read like the posts in `corpus/`, which are
the five from medium.com/valelint. `corpus/` is beside this file, in
`${CLAUDE_SKILL_DIR}`. A draft is held to that voice by two things:

- `corpus/` is what the voice sounds like. Read it. Don't work from memory.
- The `Blog` style reports the habits the corpus doesn't have, and the
  measures of a draft that are outside the corpus's range.

The style was built from the corpus with the `voice` skill of the Vale
plugin. Use that skill to change it.

## The voice

Read two posts in `corpus/` before writing. `introducing-packages.md` is the
model for a release post, and `vale-the-openapi-specification-2026-update.md`
for a tutorial. What they share:

- **The opening states the release and the feature.** "The v2.16.0 release of
  Vale includes a significant, long-awaited feature: the ability to ..." or
  "Today, I'm pleased to announce ...".
- **One running example, walked through with "we".** "In order to gain a
  better understanding of how packages work, we're going to look at an
  example." Show the command and its real output.
- **A sentence leads into each code block and ends with a colon.** "When we
  run Vale with this configuration, we get over 50 errors:".
- **Sentences explain.** They run 17 to 23 words, with the connectives left
  in: "The problem is", "This is where packages come into play", "wouldn't
  it be nice if ...?", "As you can see above".
- **Paragraphs are short.** One or two sentences, then the next step.
- **Asides go in parentheses.** "(generally speaking)", "(JSON or YAML)".
- **The post ends with "Conclusion"** and the line that invites an issue at
  the Vale repository.

## Workflow

**1. Draft from the corpus.** Write the post, or rewrite the one given.
Keep every fact, number, link, and code block. Run each command the post
shows and paste what it printed.

**2. Lint it.**

```bash
vale --no-global src/posts/<post>.md
```

Fix every `Blog` alert. A measure's message gives the draft's number, the
corpus's range, and what to change on either side:

```
Blog.Ease: Reading ease is 75.30, and the voice runs from 34.4 to 65.3.
Below it, shorten the longest sentences. Above it, join short sentences and
explain more.
```

The voice wins over the packaged styles: when `ai-tells` or `Modelese`
reports a phrase the corpus uses, switch that rule off in the posts section
of `.vale.ini` and leave the phrase as it is.

**3. Revise and repeat.** Change the paragraphs that cause the largest miss,
then lint again. Stop when the run is clean, or after three passes.

**4. Report what is still out.** A measure can stay out for a good reason.
Reading ease and long words follow the subject as well as the voice, and a
post about short terms scores easier than one about configuration. Say which
measures are out and why. Don't pad the prose to move a number.

## Limits

A draft can be inside every range and still not sound like the corpus. The
measures catch a draft that is clearly off. The corpus is five posts, so its
ranges are wide. When the run is clean, read the draft beside a corpus post
once more.

## Changing the voice

The measures are written from `corpus/`. After adding or removing a post
there, write them again:

```bash
sh <the plugin's voice skill>/scripts/voice.sh rules .claude/skills/voice/corpus .github/styles/Blog
```
