# Agents

Use Vale with an AI assistant to check what it writes and what it reads, or have the assistant run Vale itself.

An agent meets Vale in three places. The prose it writes can be checked against a voice, so a style is enforced on every draft instead of remembered. The instructions it reads, `AGENTS.md`, `CLAUDE.md`, a skill, are prose files in a repository, and can be linted like any other. And Vale itself is a tool an agent can set up and run, with the same four steps as the [Quickstart](../topics/quickstart.md). To run Vale beside an AI code reviewer, see [AI review](ai-review.md).

## [What an agent writes](agents.md#what-an-agent-writes)

A writing prompt has three parts: a persona, a set of constraints, and guardrails about where the constraints do not apply. The persona is the one thing a model does reliably. The constraints, no hedging, one slang term a sentence, sentences under 25 words, are a linter written as prose, and the guardrails, "none of this applies inside code or paths," are what Vale does by parsing the markup.

[Voices](https://github.com/jdkato/voices) is that conversion done: writing voices from the [output-style catalog](https://github.com/smixs/awesome-claude-output-styles), written as Vale rules. A rule costs nothing until a draft breaks it, where a prompt is paid for on every request, and an exit code is a fact where "I followed the style" is a claim. The [announcement](https://vale.sh/blog/voices) runs one draft through each voice and measures both.

```ini
Packages = https://github.com/jdkato/voices/releases/latest/download/Voices.zip

[*.md]
BasedOnStyles = Voices, Direct
```

`Voices` is the shared core, inflated words, throat-clearing, weasel attribution, recap endings, and is always on. `Direct`, `GenZ`, `Coach`, `Simple`, and `Claude` each add one voice beside it. `Claude` is derived from the formatting section of the published system prompts for Claude and is the demonstration of the argument: that section of a production prompt is already a linter. Voices requires Vale v3.20.0 or later and builds on [Std](https://github.com/vale-cli/Std).

### [A voice of your own](agents.md#a-voice-of-your-own)

Voices checks a draft against a voice that someone else described. To check it against yours, start from writing you already have.

**Collect a corpus.** Put a few pieces you wrote in a directory, as Markdown. The corpus is the definition of the voice. The rules and the numbers below are both measured from it.

**Write a style from it.** A rule belongs in the style when it reports nothing in the corpus and reports the drafts you would reject. If the corpus never has a statement of four words or fewer, that is a rule:

```yaml
# styles/House/Clipped.yml
extends: existence
message: "Give '%s' a few more words, or join it to the sentence beside it."
level: warning
scope: sentence & ~list
nonword: true
tokens:
  - '^(?:\S+\s+){1,3}\S+\.$'
```

Keep a page of the corpus as a [test case](../topics/testing.md) that has to come back clean.

**Measure the corpus.** A rule reports what is wrong in a draft. It doesn't report which way the draft is off. `vale ls-metrics` prints the counts behind reading ease, sentence length, and paragraph length, and the range each one takes across the corpus is a profile of the voice:

```console
$ vale ls-metrics voice/corpus
```

Write each range as a [`metric`](../checks/metric.md) rule, with a message that gives the direction:

```yaml
# styles/House/Ease.yml
extends: metric
message: "Reading ease is %s, and the voice runs from 34 to 65. Below it, shorten the longest sentences. Above it, join short sentences and explain more."
level: suggestion
formula: round(flesch_reading_ease)
condition: "> 65.0 || round(flesch_reading_ease) < 34.0"
```

A draft that scores 75 is too clipped, and the alert is an instruction an assistant can act on.

**Let your voice win.** A packaged style describes writing in general, and your corpus may do what one of its rules reports. Lint the corpus with every style the drafts get, and switch off each packaged rule that reports it, for those files only:

```ini
[posts/*.md]
BasedOnStyles = Voices, Direct, House

# The corpus has colon reveals and sentences past 25 words.
Voices.ColonReveal = NO
Direct.Length = NO
```

Run that check in your tests. When a package update adds a rule that reports the corpus, a test fails and you switch the rule off. Without the test, the assistant rewrites a phrase that was yours.

**Give the assistant all three.** A skill for writing in the voice tells the assistant to read the corpus, lint the draft with the style, and revise. Have it stop after three passes and report what is still out. Reading ease follows the subject as well as the voice, and prose padded to move a number is worse than a number that is out.

With the edit-time hook below, the assistant gets the alerts in the same turn it wrote the draft. If a rule includes a fix, the fix is applied without a decision.

## [What an agent reads](agents.md#what-an-agent-reads)

An instruction file sets a standard for a model, and you can check the file against the same standard. It should give commands that say what to do, and it should be short enough to be read on every turn. [Prompts](https://github.com/jdkato/Prompts) is a style for `AGENTS.md`, `CLAUDE.md`, `SKILL.md`, and system prompts, on any agent's file:

```ini
Packages = Prompts

[**/{AGENTS,CLAUDE,SKILL}.md]
BasedOnStyles = Prompts
```

Its rules report advice where an instruction belongs (`you should`, `make sure to`), words that don't describe an action (`handle`, `ensure`, `best practices`), more than ten absolutes or three shouted words in one file, two instructions that pull opposite ways, dates that will go stale, backslashes in paths, a section past 300 words, and a file past 2,500. For a skill, they also check its frontmatter: a `name` a loader rejects, and a `description` that runs too long, is not in the third person, or never says when to use the skill. Each rule links to the vendor guidance it enforces. List the files you mean in the section, with `**/` so it reaches skills in their own directories: a style for instructions has no business in the README. Prompts requires Vale v3.21.0 or later.

## [What an agent runs](agents.md#what-an-agent-runs)

An assistant can install Vale and write a configuration, then fix what Vale reports. What it needs beyond the Quickstart is a few facts that are easy to get wrong without reading further: only `error` sets a non-zero exit code, `--output=JSON` is the format to parse, and a term that trips spell check belongs in a vocabulary rather than in a switched-off rule.

### [AGENTS.md](agents.md#agentsmd)

[AGENTS.md](https://vale.sh/AGENTS.md) says all of that in the form assistants read. Save it in the root of your repository, where most of them find it on their own, and give it to one instead of the Quickstart.

### [Skills](agents.md#skills)

For specific tasks, there are [skills](https://vale.sh/skills) to copy in beside it, each a set of instructions an assistant follows when the task comes up:

| Skill         | What it does                                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `onboard`     | Take a repository from no Vale to a reviewed baseline in one pass: configuration, vocabulary, a decision per rule, and CI. |
| `setup`       | Install Vale, write a `.vale.ini`, sync the styles, and get a first run in a repository that has none.                     |
| `doctor`      | Check a setup end to end and give the command that fixes each broken part.                                                |
| `tune`        | Change one style choice in plain words, such as heading case, contractions, or preferred terms.                           |
| `from-guide`  | Turn a written style guide into rules, each tested against the guide's own examples.                                      |
| `rule`        | Write one rule for a house convention, with test cases, and prove it with `vale test`.                                    |
| `write-guide` | Write a readable style guide from the configuration.                                                                      |
| `vocab`       | Add a project's terms to a vocabulary, and set up a regional or other-language dictionary.                                |
| `triage`      | Turn a large first run into a decision per rule: fix, keep, downgrade, or switch off.                                     |
| `ignore`      | Take text that isn't prose, such as shortcodes and templating tags, out of Vale's view without switching a rule off.      |
| `fix`         | Run Vale, fix the error-level alerts, and open a pull request per file. Warnings and suggestions are left for a person.   |
| `ci`          | Run Vale in GitHub Actions, a pre-commit hook, or another runner.                                                         |
| `commits`     | Lint commit messages against the convention the history already follows.                                                  |

The skills run the CLI you installed and don't need an account.

### [MCP](agents.md#mcp)

Vale has an MCP server built in, so an assistant can call the engine as tools: lint a draft with your configuration, ask which rules apply to a file, and compile, test, and stress a rule before saving it. It runs on your machine and needs no account:

```
vale mcp
```

[MCP](mcp.md) has the client setup and the tools.

### [Claude Code](agents.md#claude-code)

In Claude Code, the skills and two hooks install together as one plugin, [agent tools](https://vale.sh/agents):

```
/plugin marketplace add vale-cli/agent-tools
/plugin install vale@agent-tools
```

The hook lints each prose file as the assistant writes it and hands back the alerts, so a mistake is fixed in the same turn it was made. By default it hands back errors only, since a project's warnings and suggestions are advisory by its own choice; the plugin's `level` setting widens that to `warning` or `suggestion` for a style whose rules are deliberately advisory, which is what a voice is.

A second hook lints each commit message the assistant writes, in a repository whose configuration has a `[COMMIT_EDITMSG]` section.

[Agent setup](agent-setup.md) walks through every skill, the hooks, and the experimental plugins that come from the same marketplace.
