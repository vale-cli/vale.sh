# Agents

vale.sh is the website for Vale: a SvelteKit site in `src/`, the blog in
`src/posts/`, and the documentation in `docs/`.

## Commands

```console
$ pnpm install
$ pnpm test            # node:test suites under tests/
$ pnpm run check       # svelte-check
$ pnpm run lint        # prettier and eslint
$ pnpm run validate    # adopters.json, press.json, events.json
```

Run the tests for what you changed before handing work back. Add a test with
each change to `script/`, `src/lib/tools/`, or a Vale style.

## Working here

- Leave the dev server to the user. Name the route to look at instead of
  running `pnpm run dev` or `pnpm run preview`.
- Regenerate data files with their script. Don't edit them by hand. `pnpm
  run posts` writes `src/lib/data/lint.json`, and the `make` targets in the
  `Makefile` write the other files under `src/lib/data/`.
- `vale sync` writes the packages under `.github/styles/`. Only `Blog` and
  `config/` there belong to this repository.
- Change prose files with the editing tools, not a shell command. A hook
  lints each file after an edit, and a change made from the shell skips it.
- Commit and push only when the user asks.

## Writing docs

`docs/` is the copy of docs.vale.sh that GitBook syncs. After editing a page,
lint it with the agent template:

```console
$ vale sync
$ vale --output=.github/styles/config/templates/ai-tells-agent.tmpl docs/<page>.md
```

The config encodes how these docs were written before LLMs:

- Fix every error. Each finding is a construction the docs didn't use before:
  figurative verbs (`the alert carries`, `holds no prose`), negated objects
  (`needs no definition`), count lead-ins (`Two files are`), `, so ...`
  consequence clauses, and `Every X` subjects.
- Use suggestions (em dashes, semicolons) sparingly. Keep one only when a
  comma, period, or parentheses would read worse.
- Rules that are off (`For example`, `a single`, label colons, `This means
  that`) are part of the voice. Don't rewrite them away.

A fix keeps the meaning and the facts. Leave code, links, option names, and
GitBook blocks (`{% hint %}`, `{% tabs %}`) as they are. If a rewrite would
read worse than the finding, leave the finding.

CI doesn't run these rules (see `.github/styles/config/filters/ci.expr`), so a
leftover finding never fails a build.

## Writing site copy

The copy on the site's pages (everything outside the blog and the docs) is
held to the `Site` style alone: the voice of the 2022 docs. A project hook
lints each `.svelte` or `.ts` file under `src/` after an edit and reports its
alerts:

```console
$ node script/copy.mjs src/routes/<page>/+page.svelte
```

Fix each warning unless the copy is supposed to read that way
(a label colon, or a question in the reader's voice). Put a quote or a sample
of model-written prose between `vale off` and `vale on` comments. Before
handing work back, check the whole site:

```console
$ pnpm run build
$ pnpm run lint:copy
```

## Writing posts

`src/posts/` is the blog. Write a post in the voice of the posts in
`.claude/skills/voice/corpus/`, following `.claude/skills/voice/SKILL.md`.
The `Blog` style holds a draft to that voice, and a hook reports its alerts
after each edit:

```console
$ vale --no-global src/posts/<post>.md
```

`Blog` has two kinds of rule. Some report a habit the corpus never has.
`Ease`, `SentenceLength`, `ParagraphLength`, and `LongWords` report a measure
outside the corpus's range, and say which way to move it.

The voice wins over the packaged styles. When `ai-tells`, `AiTells`, or
`Modelese` reports a phrase the corpus uses, switch that rule off in the
posts section of `.vale.ini`. Leave the phrase as it is.

The four measures are generated. After the corpus changes, write them again
with the `voice` skill from the Vale plugin (`voice.sh rules`).
