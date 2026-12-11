This is the first in a series that explains one team's Vale setup end to end: what it lints, the rules it wrote, how it runs, and what you can copy from it. Every file quoted is public, and each section links to it.

[Lore](https://github.com/EpicGames/lore) is Epic Games' open source version control system, MIT-licensed, with about nine thousand stars, and the built-in version control for the Unreal Editor for Fortnite.

It's a new product in an old category, and that's the whole problem its docs face: everyone who writes about version control already has a vocabulary, and it belongs to Git or to Perforce.

<!-- A quotation: the words are the team's own. -->
<!-- vale ai-tells.FigurativeShape = NO -->

The style guide says so in one sentence: "Lore is its own version-control system. Don't import Git or Perforce mental models — Lore has its own primitives, and forcing a Git-shaped translation onto them tends to mislead more than it teaches."

<!-- vale ai-tells.FigurativeShape = YES -->

A guide can say that, but it can't enforce it across contributors and pull requests, which is why the documentation, about eighty Markdown pages, runs a style of their own with sixty-two rules. The ones that could only belong to this project exist to keep those two vocabularies out.

## The docs standards

The docs standards are a directory in the repository, `docs/developing/doc-standards`, with three parts: a `canon` that states the rules in prose, a `tools` directory with the linter config files, and the Vale style itself. The config at the repository root opens by saying what the style is and where its reasoning is kept:

```ini
# Lore docs Vale config. The Lore style incorporates rules derived from
# the Microsoft Writing Style Guide alongside project-specific rules (banned
# phrases, Git/Perforce vocabulary, MkDocs-admonition regression check,
# others). Two documented divergences from the style guide are disabled below.

StylesPath = docs/developing/doc-standards/tools/vale/styles
MinAlertLevel = warning
Vocab = Lore

IgnoredScopes = code, tt
SkippedScopes = script, style, pre, code, frontmatter

[*.md]
BasedOnStyles = Vale, Lore
```

Every rule in the style has a `link:` to the section of the [canon](https://github.com/EpicGames/lore/blob/HEAD/docs/developing/doc-standards/canon/language.md) that explains it, which means that a writer who gets a finding can read the reasoning rather than the regular expression.

That one habit is what makes the rest of this setup work, and it's the first thing to copy.

## The vocabulary rules

Two rules handle Git terms, and the split between them is the design.

Terms with a clean one-to-one Lore equivalent are substituted, as you can see in the first rule. The message says which word Lore uses, and the `replace` action means an editor can apply it:

```yaml
extends: substitution
message: "Lore uses '%s', not '%s'."
level: warning
ignorecase: true
action:
  name: replace
swap:
  working copy: working tree
  '\bHEAD\b': latest
  '\bgit index\b': stage
  '\bgit pull\b': lore sync
  '\bgit fetch\b': lore sync
```

Terms with no single safe rewrite are flagged instead. The comment at the top of that file says why the two are separate: these are "Git-isms that need writer judgment", with "either no Lore analog at all, or multiple Lore analogs depending on intent". The rule points at the guidance and leaves the choice to the writer:

```yaml
extends: existence
message: "Git-ism '%s' needs Lore-specific framing — pick the Lore primitive that matches your intent (often `branch`, `layer`, or `link`). See language.md for guidance."
level: warning
ignorecase: true
tokens:
  - detached HEAD
  - \bgit stash\b
  - \bstashed\b
  - \brefspec\b
  - \breflog\b
  - \bsubmodule\b
```

Perforce gets the same treatment, and its substitution table is a small translation dictionary between two products:

```yaml
swap:
  '\bchangelist\b': revision
  '\bchangelists\b': revisions
  '\bp4 integrate\b': lore branch merge
  '\bp4 sync\b': lore sync
  '\bp4 submit\b': lore commit
  '\bp4 revert\b': lore reset
```

You can read all three rules in [GitIsmSubstitutions.yml](https://github.com/EpicGames/lore/blob/HEAD/docs/developing/doc-standards/tools/vale/styles/Lore/GitIsmSubstitutions.yml), [GitIsmFlagged.yml](https://github.com/EpicGames/lore/blob/HEAD/docs/developing/doc-standards/tools/vale/styles/Lore/GitIsmFlagged.yml), and [PerforceIsmSubstitutions.yml](https://github.com/EpicGames/lore/blob/HEAD/docs/developing/doc-standards/tools/vale/styles/Lore/PerforceIsmSubstitutions.yml).

## Three rules about the product itself

The product's name is a rule. `Lore` alone covers it, and the parts have names of their own, so "the Lore tool" is a finding:

```yaml
extends: existence
message: "Drop the qualifier — '%s' is redundant. Use 'Lore' alone, or name a specific part (Lore CLI, Lore Server, Lore library)."
level: warning
tokens:
  - the Lore (?:tool|software|application|product|system)
```

Permission verbs are banned in the "lets you" sense, and the comment on the rule is careful about the one case where `enable` is right: "Enable the pre-commit hook" is a literal toggle. The pattern requires a person as the object, which means that the toggle is never reported:

```yaml
extends: existence
message: "Avoid permission-implying '%s'. The software is not a gatekeeper. Rewrite as 'you can ...' or use the imperative."
level: warning
ignorecase: true
tokens:
  - (?:allows?|lets?|permits?|enables?) (?:you|users?|the user)
```

The third rule is a regression check rather than a style rule. The docs moved from one admonition syntax to another, and the old one is now an error, which means that it can't drift back in:

```yaml
extends: existence
message: "MkDocs admonition syntax '%s' is not allowed. Use GFM alerts: > [!NOTE], > [!TIP], or > [!WARNING]."
level: error
nonword: true
tokens:
  - '^!!! (?:note|tip|warning|info|important|caution|danger|abstract|example|question|success|failure|bug|quote)'
```

You can read all three rules in [ProductNaming.yml](https://github.com/EpicGames/lore/blob/HEAD/docs/developing/doc-standards/tools/vale/styles/Lore/ProductNaming.yml), [PermissionVerbs.yml](https://github.com/EpicGames/lore/blob/HEAD/docs/developing/doc-standards/tools/vale/styles/Lore/PermissionVerbs.yml), and [MkDocsAdmonitions.yml](https://github.com/EpicGames/lore/blob/HEAD/docs/developing/doc-standards/tools/vale/styles/Lore/MkDocsAdmonitions.yml).

## Spelling, without the noise

Lore switches Vale's built-in spelling rule off and replaces it with its own.

The replacement keeps the default American English dictionary and adds filters for the kinds of token that technical writing is full of, each with a comment that says what it catches. Acronyms, identifiers in camel case and snake case, CLI flags, file extensions, version strings, and tokens that look like email addresses are never misspellings.

The vocabulary file then holds only "a real word the docs use intentionally that the dictionary doesn't include", and its own header says so.

```yaml
extends: spelling
message: "Possible misspelling: '%s'."
level: warning
append: true
filters:
  # Uppercase acronyms (HTTP, YAML, ADR, JWT, mTLS, gRPC, QUIC, CRDT)
  - '[A-Z]{2,}[a-z]?[A-Z]?[A-Za-z]*'
  # camelCase and PascalCase identifiers (myFlag, MyStruct, RocksDB)
  - '[a-z]+[A-Z][a-zA-Z]+'
  # CLI flags and hyphenated slugs (--force, --max-redirects, lore-style)
  - '--?[a-zA-Z][a-zA-Z0-9-]+'
  # Semver-ish version strings (v0.5, 1.2.3)
  - 'v?\d+\.\d+(?:\.\d+)?(?:-\w+)?'
```

You can read the whole rule in [Spelling.yml](https://github.com/EpicGames/lore/blob/HEAD/docs/developing/doc-standards/tools/vale/styles/Lore/Spelling.yml).

## The exemptions are documented too

About thirty of the sixty-two rules derive from the Microsoft style guide, and two of those are switched off.

The config doesn't just disable them: it says where the divergence is written down and warns against re-enabling either without updating that page. Lore puts a space on each side of a dash, and it allows a project-voice "we" for what the project decided or provides:

```ini
# Lore docs use a space before and after em/en dashes.
Lore.Dashes = NO

# Lore allows project-voice "we" / "our" / "us" — what the project
# decided, chose, recommends, provides, or did.
# (canon/language.md § Pronouns.)
Lore.We = NO
```

Then come the per-file exemptions, and they are the most honest part of the config.

The canon documents the rules by showing wrong examples, so the page that bans Git terms must contain Git terms. Each exemption is scoped to one file and explains itself:

```ini
# canon/language.md documents the Lore.* prose rules. The "Wrong" column
# in each rule's example table contains the very forms the rule bans.
[**/language.md]
Lore.PermissionVerbs = NO
Lore.ProductNaming = NO
Lore.GitIsmFlagged = NO
Lore.PerforceIsmFlagged = NO
```

The FAQ gets the same care: its headings are questions, which is why the rules on heading punctuation, first person, and contractions are off for that one file. The note there says that "rewording them would change the questions".

Source: [.vale.ini](https://github.com/EpicGames/lore/blob/HEAD/.vale.ini).

## How it runs

Not in CI, as far as the public workflows show. The gate is a script and a review.

`scripts/docs-lint.sh` runs the three linters the docs standards name in sequence: Vale for prose, `markdownlint` for structure, and `lychee` for links. It continues through all three when one fails, which lets a contributor see every finding in one run, and then it prints a summary.

Its exit codes are specified: zero when every linter that ran was clean, one when a linter reported findings, and two when a linter couldn't run or none is installed, because "a run with no signal isn't a clean check". A contributor with only some of the tools gets a warning for each missing one and results from the rest.

The recommended Vale invocation excludes the template files the link checker also skips:

```bash
vale --glob='!*-template.md' docs/
```

Source: [the doc-standards tools README](https://github.com/EpicGames/lore/blob/HEAD/docs/developing/doc-standards/tools/README.md).

## Key points

- **A `link:` on every rule**, pointing at the page that explains it. The rule becomes a pointer into the style guide instead of a verdict.
- **Substitute or flag, never both.** A term with one right answer gets a replacement; a term that needs judgment gets a message that lists the options.
- **Exempt by file, and say why.** A style guide that shows wrong examples has to be exempt from itself, one file at a time, with the reason in the config.
- **Filter spelling by token shape** before adding words to a vocabulary. The vocabulary is then short, and each of its entries is a real decision.
- **A regression rule for the last migration.** The syntax you moved away from is an error, so it stays gone.

Epic Games is on the [adopters page](/adopters) under Developer tools, with a link to this config. The next post in the series reads another team's setup the same way.

This is the second post in a series that explains one team's Vale setup end to end: what it lints, the rules it wrote, how it runs, and what you can copy from it. Every file quoted is public, and each section links to it.

GOV.UK is known for plain English, and its style guide's "words to avoid" list is the best-known part of it. The rule against "deliver" is on there, with its explanation: pizzas, post, and services are delivered, but improvements aren't.

The Government Digital Service turned that list, and the rest of its technical style guide, into a Vale style that any government team can point at. Then one team, GOV.UK One Login, put it somewhere nobody expects a prose linter: the Gradle build of its Android app.

## The style guide, as rules

The package is [tech-docs-linter](https://github.com/alphagov/tech-docs-linter), fifteen rules that its README calls "rules based on the GOV.UK Technical Style guide".

The guide's voice comes through in the two words-to-avoid rules, and it's intact because the rule's replacement column is the guide's own text. As you can see below, an error reads like the guide:

```yaml
extends: substitution
message: "From style guide words to avoid: \" '%s' instead of '%s'.\""
level: error
ignorecase: true
scope: text
swap:
  deliver: use ‘make’, ‘create’, ‘provide’ or a more specific term (pizzas, post and services are delivered - not abstract concepts like improvements)
  drive: use ‘create’, ‘cause’ or ‘encourage’ instead (you can only drive vehicles, not schemes or people)
  '(going | moving forward)': use ‘from now on’ or ‘in the future’ (it’s unlikely we are giving travel directions)
  utilise: use ‘use’
  in order to: usually not needed - do not use it.  For technical documentation use ‘so you can’
  '(easy | easily)':  this can demoralise users if they do not find it easy
```

The guide has a second list, words to avoid unless a condition holds, and that list is its own rule at the warning level, because the writer has to decide.

The conditions are kept too: "commit" is fine "unless you are talking about version control", "tackle" unless it's fishing tackle or rugby, "drive out" unless it's cattle.

```yaml
extends: substitution
message: "The style guide suggests: '%s' instead of '%s'."
level: warning
swap:
  commit: use ‘plan to [fulfill your commitment]’ unless you are talking about version control
  key: usually not needed but can use ‘important’ or ‘significant’ (unless it unlocks something)
  robust: depending on context, use ‘well thought out’ or ‘comprehensive’ (unless talking about a sturdy object)
  tackle: use ‘stop’, ‘solve’ or ‘deal with’ (unless talking about fishing tackle or a physical tackle, like in rugby)
```

Two more rules are about government writing in particular.

Acronyms must be defined the first time they appear, as an error, and the rule is a conditional: the first pattern finds a three-to-five-letter acronym, the second finds it spelled out with the acronym in brackets, and the finding is reported when the first appears without the second. The exceptions are the acronyms every reader of a government document already knows.

```yaml
extends: conditional
message: "'%s' must be defined in the first instance"
level: error
first: '(?<!/)\b([A-Z]{3,5})\b(?!/\b)(?!-\d)'
second: '(?:\b[A-Za-z-]+ )+\(([A-Z]{3,5})\)'
exceptions:
  - DSIT
  - GDS
  - HMRC
  - DVLA
  - NHS
```

The service's own name is a rule too, because the sign-in service is "One Login" (two words) and the misspellings rule says so with a replacement action.

```yaml
extends: substitution
message: "The GOV.UK style guide recommends using '%s' instead of '%s'"
level: error
action:
  name: replace
swap:
  OneLogin: One Login
```

The rest are structure: headings deeper than H4 are an error, brackets in headings are an error, a heading with no content under it gets a warning, and a sentence over twenty-five words gets the guide's advice to split it.

Sources: [words-to-avoid.yml](https://github.com/alphagov/tech-docs-linter/blob/HEAD/styles/tech-writing-style-guide/words-to-avoid.yml), [words-to-avoid-unless.yml](https://github.com/alphagov/tech-docs-linter/blob/HEAD/styles/tech-writing-style-guide/words-to-avoid-unless.yml), [acronyms.yml](https://github.com/alphagov/tech-docs-linter/blob/HEAD/styles/tech-writing-style-guide/acronyms.yml), [common-misspellings.yml](https://github.com/alphagov/tech-docs-linter/blob/HEAD/styles/tech-writing-style-guide/common-misspellings.yml).

## Published as a package

Teams don't copy the rules, because the repository publishes them as a release and a team's configuration points to that release.

The GOV.UK Tech Docs Template, the gem government teams use to publish technical documentation, points at the latest one:

```ini
StylesPath = styles
Packages = https://github.com/alphagov/tech-docs-linter/releases/latest/download/tech-writing-style-guide.zip
SkippedScopes = pre, code, script, style
MinAlertLevel = suggestion

[*.{md,org,txt,erb,html}]
BasedOnStyles = tech-writing-style-guide
TokenIgnores = `[^`]+`
```

Take a second look at the section header: the template lints Markdown, Org, plain text, ERB templates, and HTML with one style, because a docs site built from a Ruby gem has prose in all five.

One Login's own technical docs pin a specific release rather than the latest, and raise the floor to errors only:

```ini
Packages = https://github.com/alphagov/tech-docs-linter/releases/download/v0.1.0/tech-writing-style-guide.zip
MinAlertLevel = error
```

Ten One Login repositories have a Vale config today: the technical docs, the Android app, its shared libraries for UI, networking, authentication, logging, and secure storage, the credential-sharing work, and the pipeline repository that the rest inherit from.

The sources for this section are [tech-docs-gem/.vale.ini](https://github.com/alphagov/tech-docs-gem/blob/HEAD/.vale.ini) and [govuk-one-login/tech-docs/.vale.ini](https://github.com/govuk-one-login/tech-docs/blob/HEAD/.vale.ini).

## In the Android build

This is the part you should read twice. One Login's Android repositories share a pipeline, and its build logic registers two Gradle tasks: `valeSync`, which downloads the packages, and `vale`, which lints the repository.

Both are in Gradle's "verification" group beside the tests, `vale` depends on `valeSync`, and the standard `check` task is made to depend on `vale`. Running the app's checks runs Vale, with no separate CI step to forget.

```kotlin
val vale =
    rootProject.tasks.register("vale", Exec::class.java) {
        description = "Lint the project's markdown and text files with Vale."
        group = "verification"
        dependsOn(valeSync)
        args(
            ".",
            "--no-wrap",
            "--config=${project.valeConfigFile()}",
            "--glob=!**/{build,.gradle,mobile-android-pipelines}/**",
        )
    }

val check =
    rootProject.tasks
        .maybeCreate("check")
        .apply { dependsOn(vale) }
```

The config the task points at does something the docs template doesn't: it tells Vale to read Kotlin and Gradle files as Java, which puts them through the code parser. As a result, the comments in the app's source are linted against the same style as its Markdown.

Google's style is layered on for the general rules, with three of its punctuation checks switched off for code comments.

```ini
Packages = Google, \
https://github.com/alphagov/tech-docs-linter/releases/latest/download/tech-writing-style-guide.zip

# Treat unsupported file extensions as java
[formats]
kt = java
kts = java
gradle = java

[*.md]
BasedOnStyles = Vale, Google, tech-writing-style-guide

[*.java]
BasedOnStyles = Vale, Google, tech-writing-style-guide
Google.Spacing = NO
Google.Parens = NO
Google.Quotes = NO
```

The vocabulary reads like an Android team's: `Coroutine`, `Detekt`, `ktlint`, `Zsh`, and the acronyms of the identity programme. The tasks have unit tests of their own, one for the plugin and one for the extension that resolves the Vale binary.

Sources: [`vale-config.gradle.kts`](https://github.com/govuk-one-login/mobile-android-pipelines/blob/HEAD/buildLogic/plugins/src/main/kotlin/uk/gov/pipelines/vale-config.gradle.kts), [the pipeline's .vale.ini](https://github.com/govuk-one-login/mobile-android-pipelines/blob/HEAD/buildLogic/config/vale/.vale.ini), [ValeConfigPluginTest.kt](https://github.com/govuk-one-login/mobile-android-pipelines/blob/HEAD/buildLogic/plugins/src/test/kotlin/uk/gov/pipelines/ValeConfigPluginTest.kt).

## The infrastructure docs, on a different base

Not every GOV.UK team starts from the same package. The platform team's infrastructure docs run Red Hat's style with a GOV.UK style over it, and its config is a list of what it turned off and why.

Contractions are off because "GOV.UK style is to not use contractions" (with the link), and the rule against linking to GitHub is off because "We use GitHub."

One rule is off with a date and a version, because that release broke it. The file is a record of decisions, which is what a configuration should be.

```ini
Packages = RedHat
Vocab = PlatformEngineering

[*.md]
BasedOnStyles = Vale, RedHat, GOVUK, PlatformEngineering
RedHat.Contractions = OFF # GOV.UK style is to not use contractions
RedHat.GitLinks = OFF # RedHat style says not to link to GitHub. We use GitHub.
RedHat.Spelling = OFF # We want to rely on our own spelling rules
```

The source for this section is [govuk-infrastructure/.vale.ini](https://github.com/alphagov/govuk-infrastructure/blob/HEAD/.vale.ini).

## Key points

- **Keep the guide's voice in the rule.** The replacement column is where the explanation goes, and a message that reads like the style guide gets followed.
- **Split "avoid" from "avoid unless".** One is an error; the other is a warning with the condition in the message, because the writer decides.
- **Publish rules as a release**, and let teams choose between `latest` and a pinned version.
- **Put the linter in the build tool your team already runs.** A `check` task that depends on `vale` can't be skipped by a CI change.
- **Lint the comments.** Mapping source files to the code parser puts the same standard on the prose inside the code.

GOV.UK and GOV.UK One Login are both on the [adopters page](/adopters) under Academia & public sector.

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

This is the fourth post in a series that explains one team's Vale setup end to end: what it lints, the rules it wrote, how it runs, and which parts you can copy. Every file quoted is public, and each section links to it.

[pnpm](https://github.com/pnpm/pnpm) is a package manager for JavaScript, with about thirty-seven thousand stars. The `main` branch holds the newest major version (a Rust CLI that succeeded the TypeScript one, which moved to a release branch in November), a registry server, and the website docs for both. The docs come to about 180 Markdown pages.

It also contains a lot of prose that isn't documentation. A change to a published package comes with a changeset, a short Markdown file that becomes a line in the release notes, and more than five thousand Rust files (plus a few dozen TypeScript ones) have comments.

The writing rules for all of it were already written down, in `AGENTS.md`. That file opens by saying who it's for: it "provides context and instructions for AI agents working on the pnpm codebase."

Agents write a share of this repository's prose, and the pull request that added Vale is an example of this (its footer says agents wrote it).

An instruction file asks, and nothing checks whether the answer followed it. The pull request states the goal in one line: "the repo's writing rules are checked by a machine, as its code rules already are."

The check is the same for every author, which means that a person and an agent get the same alert, with the same message, at the same line.

The setup doesn't treat that prose as one thing. A docs page, a release note, a contributor README, and a code comment have different readers, so one style is set four ways.

## Rules written for the repository

pnpm tried the published packages first. The pull request names Google, Microsoft, RedHat, and write-good, and says they "were too noisy to block on, for example 1,300 passive-voice hits in the v12 docs alone".

As a result, the style is written for the repository instead, "following the GitLab model": twenty-five short rules in `.config/vale/styles/pnpm`, each small enough that you can read it in one screen.

Twenty of them have a `link:` to the guideline they enforce. Fourteen point at a page of the Google developer documentation style guide, and six point at a section of `AGENTS.md`. Passive voice, the rule that produced the 1,300 hits, is kept as a suggestion, and its message uses the project's own example: "Name the actor: 'pnpm reads the file', not 'the file is read'."

The levels are the design. Twenty rules are errors, four are warnings, and one is a suggestion, and only errors fail a run.

A rule is an error when a pattern can decide the question, and a warning when the writer has to. This one is an error:

```yaml
extends: existence
message: "Replace '%s' with a measurement, or remove it."
link: https://developers.google.com/style/excessive-claims
level: error
ignorecase: true
tokens:
  - blazing(?:ly)? fast
  - lightning fast
  - seamless(?:ly)?
  - robust
  - powerful
  - cutting[- ]edge
  - state[- ]of[- ]the[- ]art
  - game[- ]chang(?:er|ing)
  - best[- ]in[- ]class
  - world[- ]class
  - significantly
  - dramatically
  - drastically
  - super fast
```

For a package manager whose pitch is speed, that message is a policy: a claim about performance comes with a number.

The product-name rule shows the same care about false positives. It fixes `Github` and `NodeJS`, but a lowercase `github` is flagged only when it stands alone, so a URL or a package name passes. Here are three of its twelve entries:

```yaml
swap:
  '(?:Pnpm|PNPM)': pnpm
  '(?:Github|(?<![\w./@-])github(?![\w./-]))': GitHub
  'lock file|lock-file': lockfile
```

Spelling isn't Vale's job here. The pull request leaves it with cspell, "which also checks code identifiers. Vale cannot see those."

Sources: [the pnpm style](https://github.com/pnpm/pnpm/tree/main/.config/vale/styles/pnpm), [Puffery.yml](https://github.com/pnpm/pnpm/blob/main/.config/vale/styles/pnpm/Puffery.yml), [Terms.yml](https://github.com/pnpm/pnpm/blob/main/.config/vale/styles/pnpm/Terms.yml), [pull request #17238](https://github.com/pnpm/pnpm/pull/17238).

## One style, four sections

The config is under fifty lines, and it opens by saying where the rules are:

```ini
# Prose linting. The rules live in .config/vale/styles/pnpm, and each one links
# the guideline it enforces.
StylesPath = .config/vale/styles
MinAlertLevel = suggestion

[*.md]
BasedOnStyles = pnpm
pnpm.Emphasis = NO
pnpm.History = NO
pnpm.InsteadOf = NO
pnpm.Internals = NO
pnpm.Reasoning = NO
pnpm.ReleaseLine = NO
# Contributor text is held to the user-facing rules except these, which
# are not yet fixed across it.
pnpm.Dashes = warning
pnpm.Headings = warning

[{pnpm,pnpr}/docs/**/*.md]
pnpm.Dashes = warning
pnpm.Headings = error
pnpm.Internals = YES

[.changeset/*.md]
pnpm.Dashes = error
pnpm.Emphasis = YES
pnpm.Headings = NO
pnpm.InsteadOf = YES
pnpm.Internals = YES
pnpm.Reasoning = YES
pnpm.ReleaseLine = YES
```

Vale merges every section whose glob matches a file, so the first section is the baseline for all Markdown and the next two only state what differs. A fourth section, which we'll cover below, does the same for source files.

When we read them together, they give each kind of text its own subset:

- **Contributor Markdown** gets nineteen rules. The six that are off only make sense for a release note or a comment. Dashes and heading case are warnings for now.
- **The website docs** get twenty. Sentence-case headings become an error, and `Internals` comes on.
- **Changesets** get twenty-three, the most of any section, and the dash rule is an error.
- **Rust and TypeScript comments** get fifteen. The rules about Markdown are off, and the one rule written for comments is on.

The two `warning` lines in the first section are a debt, and the config says so: the rules "are not yet fixed across it". The pull request gives the size, about 8,100 em dashes in contributor Markdown and comments, and lists making the rule an error there as a planned follow-up.

Half of that debt has since been paid. A month later, a second pull request rewrote the remaining dashes out of the Rust and TypeScript comments and made the rule an error there, which is why the source section below has no `warning` line of its own.

`Internals` is the rule that divides the readers. `AGENTS.md` lists what counts as user-facing text and then states the limit: "User-facing text names only what the user can reach: their project, their config, the `pnpm` command, npm, Node.js." The rule is that sentence as a pattern:

```yaml
extends: existence
message: "User-facing text names only what the user can reach. Describe the behavior instead of '%s'."
link: https://github.com/pnpm/pnpm/blob/main/AGENTS.md#user-facing-text
level: error
ignorecase: true
tokens:
  - pacquet
  - (?:the )?Rust (?:implementation|CLI|rewrite|port)
  - (?:the )?TypeScript (?:implementation|CLI)
  - just recipe
```

`pacquet` is the name of the Rust CLI inside the repository, and a contributor README can say it freely. A docs page or a release note that says it fails the build, because the reader of those knows only the `pnpm` command.

Sources: [.vale.ini](https://github.com/pnpm/pnpm/blob/main/.vale.ini), [Internals.yml](https://github.com/pnpm/pnpm/blob/main/.config/vale/styles/pnpm/Internals.yml), [AGENTS.md](https://github.com/pnpm/pnpm/blob/main/AGENTS.md#user-facing-text).

## Release notes get the most rules

A changeset is only a few sentences long, but it's the most-read text a change produces. The guide says why it gets its own standard: "Someone skimming the changelog for the one entry that affects them should read it once and know what changed for them."

Release blog posts are assembled from the same entries, "so their wording is the wording users see."

Four rules run only on changesets. `Emphasis` removes bold and italics, and `ReleaseLine` rejects "pnpm v11" and "pnpm v12" in the text, because the package targets in the changeset's header already put the entry on the right release page.

The other two catch a sentence that explains itself too much:

```yaml
extends: existence
message: "A release note states what pnpm does now. Move '%s' and the reasoning after it to the commit body."
link: https://github.com/pnpm/pnpm/blob/main/AGENTS.md#changeset-style
level: warning
ignorecase: true
tokens:
  - so that
  - this ensures
  - this means that
  - which ensures
  - in order to
```

`InsteadOf` does the same for "instead of" and "rather than", with the guide's wording as its message: "End with the issue link, not with the old behavior."

Both rules are warnings because "so that" is sometimes the right phrase (the guide's own corrected example keeps a "so" clause), which leaves the decision to the writer.

The messages are what make these rules useful. Each one says where the cut text belongs, which is the commit body, so the writer is moving a sentence rather than losing it.

The guide pairs the rules with examples, and one shows what they are for. Before:

```text
Sped up installs in large workspaces: the fast lockfile-update check no longer compares every project against every lockfile entry (or copies the whole lockfile before discovering a change needs the resolver), project ordering uses faster hashing, and the version-preference table builds in parallel [#14352](https://github.com/pnpm/pnpm/issues/14352).
```

After:

```text
Sped up installs in large workspaces. The check that decides whether the lockfile needs updating no longer compares every project against every lockfile entry [#14352](https://github.com/pnpm/pnpm/issues/14352).
```

The guide asks the writer to reread an entry before committing and "ask what makes it read as generated", and it lists the usual answers: "an em dash, an 'instead of' tail, and a colon-joined list of internals." The first two are rules, and the third is partly `Internals`.

A request to reread is the kind of instruction that gets skipped, but a failed check isn't. Its message tells an agent what to do next as plainly as it tells a person.

Sources: [Reasoning.yml](https://github.com/pnpm/pnpm/blob/main/.config/vale/styles/pnpm/Reasoning.yml), [InsteadOf.yml](https://github.com/pnpm/pnpm/blob/main/.config/vale/styles/pnpm/InsteadOf.yml), [ReleaseLine.yml](https://github.com/pnpm/pnpm/blob/main/.config/vale/styles/pnpm/ReleaseLine.yml), [the changeset style](https://github.com/pnpm/pnpm/blob/main/AGENTS.md#changeset-style).

## A rule for comments

Vale reads a source file's comments and skips its code, so the last section of the config points the same style at Rust and TypeScript:

```ini
[*.{rs,ts}]
BasedOnStyles = pnpm
pnpm.Ellipses = NO
pnpm.Emphasis = NO
pnpm.Headings = NO
pnpm.InsteadOf = NO
pnpm.Internals = NO
pnpm.LinkText = NO
pnpm.Reasoning = NO
pnpm.ReleaseLine = NO
pnpm.Spacing = NO
pnpm.Terms = NO
```

Ten rules are off in this section. Some check Markdown that a comment doesn't have, and some would report false positives on code: a comment is where `pacquet`, a lowercase `github`, and aligned spacing all belong.

The dash rule had to learn about code before it could block here. In a comment, `--` is sometimes syntax and not punctuation, so the rule's pattern now skips the `--` inside a code span and the one that separates a cspell directive from its reason.

The plain-language core stays on, along with one rule that exists only for this section:

```yaml
extends: existence
message: "Describe the current contract. '%s' is history, and history belongs in the commit message."
link: https://github.com/pnpm/pnpm/blob/main/AGENTS.md#comments
level: error
ignorecase: false
tokens:
  - '[Tt]he (?:old|original|previous) (?:code|implementation|approach|logic)\b'
  - '\b(?:was|were) (?:changed|renamed|moved|replaced) (?:to|from|by)\b'
```

The guide's rule is that a comment describes what the code guarantees, not what it replaced: "That's what `git log` and `git blame` are for." A comment about the previous implementation is true on the day it's written and stale after the next change, and this rule is the one place in the style where a pattern catches a habit of thought.

The repeated-word rule also knows where it's running. Its exceptions are `Errors`, `Panics`, and `Safety`, the section headings a Rust doc comment uses.

Sources: [History.yml](https://github.com/pnpm/pnpm/blob/main/.config/vale/styles/pnpm/History.yml), [Repetition.yml](https://github.com/pnpm/pnpm/blob/main/.config/vale/styles/pnpm/Repetition.yml), [Dashes.yml](https://github.com/pnpm/pnpm/blob/main/.config/vale/styles/pnpm/Dashes.yml), [the comment rules](https://github.com/pnpm/pnpm/blob/main/AGENTS.md#comments), [pull request #17851](https://github.com/pnpm/pnpm/pull/17851).

## The guide is linted too

`AGENTS.md` is a Markdown file, which means the style runs on it too, and a guide that tells writers not to say "leverage" has to say "leverage". It switches three rules off around the two bullets that quote the rejected words, and says why in a comment:

```markdown
<!-- The rules below quote the words the prose linter rejects. -->
<!-- vale pnpm.Substitutions = NO -->
<!-- vale pnpm.Puffery = NO -->
<!-- vale pnpm.NoteThat = NO -->
- **Plain words.** "Use", not "leverage". "Many", not "numerous". "If", not "in the event that".
```

That's the only use the guide allows: "Fix an alert by rewriting the sentence. Turn a rule off with a `<!-- vale <rule> = NO -->` comment only where the text quotes the words the rule rejects."

The same section says plainly what a linter is. "Vale flags patterns, not meaning", it says, and it gives the writer the checks no pattern can make: whether the opening answers the reader's question, and whether conditions are easy to find.

<!-- A quotation: the words are the team's own. -->
<!-- vale ai-tells.BareNames = NO -->

It also guards against the lazy fix for a hedging alert: "If behavior is uncertain, name the condition or source of uncertainty instead of removing it."

<!-- vale ai-tells.BareNames = YES -->

Source: [Prose linting](https://github.com/pnpm/pnpm/blob/main/AGENTS.md#prose-linting).

## How it runs

The same script runs locally and in CI. `pnpm lint:prose` runs `lint-prose.mjs`, which asks Git for every tracked Markdown, Rust, and TypeScript file, drops fixtures, vendor directories, changelogs, and licenses, and passes the rest to Vale in batches of 200 to stay "under the Windows command-line limit".

Because the script sets `--minAlertLevel=error`, a run prints only what fails it. The pull request puts a full run at about eleven seconds.

Changesets get different handling, and the script's opening comment explains it:

```js
// Released changesets stay in .changeset/ and are not rewritten, so only the
// changesets added since PROSE_BASE (default: origin/main) are linted.
```

A released note is a record, and holding it to a rule written later would mean editing history. For that reason, the script lists the changesets a branch adds, and in CI the base is the pull request's base commit.

The `Prose` workflow runs on any pull request that touches Markdown, Rust, TypeScript, or the Vale files, and on every push to `main`.

It doesn't use an action to install Vale, and the reason is the most pnpm part of the setup: pnpm installs it. Since version 12.26, pnpm can install a command-line tool from its publisher's releases, so Vale is a dev dependency in a small tools project:

```json
"vale": "aqua:vale-cli/vale@3.24.0"
```

`pnpm install:tools` installs it for a contributor, and a short composite action does the same in CI. The pull request that made the change says what the lockfile adds: it "pins each download's sha256 for every platform", which replaced a hash that was pinned by hand in the workflow file.

A blocking check has to start green, so the pull request that added the rules also fixed what they found: about 1,100 errors across 300 files, with only prose and comment text changed. Where a heading was rewritten to sentence case, its anchor was kept, so no link to the docs broke.

Sources: [lint-prose.mjs](https://github.com/pnpm/pnpm/blob/main/.github/scripts/lint-prose.mjs), [prose.yml](https://github.com/pnpm/pnpm/blob/main/.github/workflows/prose.yml), [the tools project](https://github.com/pnpm/pnpm/blob/main/.config/tools/package.json), [pull request #18624](https://github.com/pnpm/pnpm/pull/18624).

## Key points

- **Sort the prose by reader before writing rules.** Docs, release notes, contributor text, and comments each got a section, and a rule runs only where its reader is.
- **Write the baseline once and state the differences.** Sections merge, so the narrow ones are three to seven lines each.
- **Back the agent instructions with a linter.** `AGENTS.md` states the rule, the Vale rule links back to it, and the same check runs on every author.
- **Put the destination in the message.** "Move it to the commit body" gets a better edit than "remove it".
- **Make it an error only when a pattern can decide.** "So that" is a warning; "blazing fast" isn't.
- **Leave released text alone.** Lint what a branch adds, so that nobody is asked to rewrite a record.
- **Fix the corpus in the pull request that adds the gate,** and mark what's left as a warning with a comment saying so. pnpm paid half of that debt within a month.

You can find pnpm on the [adopters page](/adopters) under Developer tools, with a link to this config.

This is the third post in a series that explains one team's Vale setup end to end: what it lints, the rules it wrote, how it runs, and what you can copy from it. Every file quoted is public, and each section links to it.

The Rubin Science Platform is where astronomers query and analyze Vera C. Rubin Observatory's data, and [rsp.lsst.io](https://rsp.lsst.io) is its documentation: about 145 reStructuredText and Markdown pages, built for eight deployments of the platform.

The project already had a written style guide. What it lacked, in the words of the issue that added Vale, was any feedback before review: "authors and reviewing agents get no editorial feedback until a human reviewer catches issues."

The design decision came first and shaped everything after it: Vale's findings would be advice, never a gate. The config says so in its opening comment:

```ini
# Vale (https://vale.sh) provides advisory editorial linting of the prose in
# this repository. Findings are informational: they never fail CI. See
# docs/contributing/vale.rst for how to run and tune Vale.
```

An advisory linter is only useful if writers read what it says, which is why the rest of the setup is about making the list short enough to read.

## A tuning pass, with the numbers

The base is Google's developer documentation style, which the project's own style guide already defers to. When it ran unchanged over an astronomy corpus, it produced a wall.

For that reason, the issue made a tuning pass a requirement before merge: run the full corpus, find each Google rule producing "a high volume of low-value flags", and switch it off or demote it, with a one-line reason in the config. The stated goal was that "a PR touching a typical page should see a *useful, short* list of annotations, not a wall."

Thirteen rules were changed: eight are off and five are suggestions, and each reason says what the rule got wrong on this corpus. Two include the count that justified the change:

```ini
# "RSP", "TAP", "API" etc. appear on nearly every page; spelling them out on
# each mention is not this project's convention (109 flags, no value).
Google.Acronyms = NO

# Parenthetical asides are common and acceptable in this procedural prose
# (190 flags — by far the noisiest rule on this corpus).
Google.Parens = NO

# "Will"/future tense is idiomatic and unavoidable in roadmap/scheduling prose.
Google.Will = suggestion
```

`Google.Headings` is off because, the comment says, it "mis-parses RST directive titles and product names", so sentence case is left to review. Run over the corpus again, the format isn't the cause: the same headings fail in Markdown.

Most of the 75 alerts are names the rule can't know, such as PyVO, Avro, and the Rubin Science Platform. A capitalization rule takes the vocabulary as its exceptions, so the fix is a vocabulary entry for each, written the way the name is spelled; the current `pyvo` entry is why "Querying with PyVO" fails.

<Callout kind="note" title="Fixed in Vale v3.26.1: acronyms in sentence case">

Six of those alerts were a Vale bug. Sentence case rewrote an acronym like any other word, "TAP" as "Tap" at the start of a heading and "tap" anywhere else, so "TAP endpoint" and "UWS job list" were flagged as wrong. From v3.26.1, a word written in capitals keeps them.

</Callout>

`Vale.Terms` is off for a similar reason. The comment says that its alerts are "on tokens that are correct in context", such as `rsp` inside URLs and package names and `jupyter` in commands.

Switched back on, it reports 108 alerts, and most of them come from the vocabulary rather than the text. `Vale.Terms` holds the docs to each entry's case, and the vocabulary lists `jupyter`, `pyvo`, and `dayobs` in lowercase, so every "Jupyter" is an error. An entry written as `[Jj]upyter` accepts both.

<Callout kind="note" title="Fixed in Vale v3.26.1: Sphinx substitutions">

Some of those alerts were Vale's. A substitution such as `|rsp-at|` is defined in the project's Sphinx configuration, which Docutils never sees, so it reached Vale as written and the `rsp` inside it was flagged. From v3.26.1, a substitution Docutils can't resolve is skipped. The same release fixes where an alert lands when the converter has rewritten part of a paragraph: the title of a `:ref:` put its alert on the first `rsp` in the file, inside an earlier role's name. With both fixes, the count drops from 108 to 92.

</Callout>

<!-- A quotation: the words are the team's own. -->
<!-- vale ai-tells.HouseStyle = NO -->

One more rule is still on, at a lower level, because it agrees with the project's style guide: "House style *encourages* contractions, and this rule agrees — it suggests 'don't' over 'do not' — so keep it as a low-key suggestion."

<!-- vale ai-tells.HouseStyle = YES -->

The pull request recorded where that left the corpus: 300 alerts, of which 31 are errors, 92 warnings, and 177 suggestions.

Sources: [.vale.ini](https://github.com/lsst/rsp_lsst_io/blob/HEAD/.vale.ini), [issue #100](https://github.com/lsst/rsp_lsst_io/issues/100), [pull request #105](https://github.com/lsst/rsp_lsst_io/pull/105).

## Two house rules

The RSP style has two rules, one for each house rule in the style guide that a pattern can check. Both have a `link:` to the guide, and both say in a comment which section of the guide they come from.

The first is about "we". The guide says never to use it, "since that's ambiguous": name Rubin Observatory if you mean the project, and say "you" if you mean the reader.

Google has a rule for this, and the RSP rule replaces it so the message can give both answers. The config's comment calls Google's coverage of reStructuredText "thin", but over this corpus `Google.We` finds every line `RSP.We` does, plus five more, each of them "US".

That's the real difference, and you can see it in what the RSP token list leaves out:

```yaml
extends: existence
message: "Address the reader as 'you', not '%s'. If you mean the project, name 'Rubin Observatory'."
link: https://rsp.lsst.io/contributing/style-guide.html
level: warning
ignorecase: true
tokens:
  # "us" is deliberately omitted: it collides with "US" (US Pacific time, US
  # facilities) far more often than it appears as the first-person pronoun.
  - "we"
  - "we're"
  - "we've"
  - "we'll"
  - "our"
  - "ours"
```

The second is "never use 'here' as link text". Text becomes a link through its markup, which is why the rule reads the source with `scope: raw` and matches the two reStructuredText forms a link takes: an inline hyperlink, and a `:doc:` or `:ref:` role with explicit text:

```yaml
extends: existence
message: "Don't use '%s' as link text; make the relevant noun or phrase the link."
link: https://rsp.lsst.io/contributing/style-guide.html
level: warning
nonword: true
scope: raw
tokens:
  - '(?i)`\s*(?:here|click here|this page)\s*<[^>]+>`_'
  - '(?i):(?:doc|ref):`\s*(?:here|click here|this page)\s*<[^>]+>`'
```

The guide also asks for one sentence per line. The issue lists that rule as part of the project's style that's out of scope for Vale, and it's left to review.

Sources: [We.yml](https://github.com/lsst/rsp_lsst_io/blob/HEAD/styles/RSP/We.yml), [LinkText.yml](https://github.com/lsst/rsp_lsst_io/blob/HEAD/styles/RSP/LinkText.yml), [the style guide](https://github.com/lsst/rsp_lsst_io/blob/HEAD/docs/contributing/style-guide.rst).

## A vocabulary built from the corpus

The vocabulary wasn't written from memory. Vale's spelling rule ran over every page, and each flag went one of two ways: a real term went into the vocabulary, and a real typo was fixed in the same pull request.

That pass found eight typos, among them `menue`, `perfoming`, and two product names spelled wrong: `TOPCat` for TOPCAT and `Comanage` for COmanage.

The file is grouped by where a term comes from, with a header for each: Rubin and RSP project terms, people named in release notes, astronomy terms such as `coadd` and `dayobs`, software, and a last group for tokens that only look like words because of the markup.

That last group accepts any lowercase `snake_case` token, since API names read as prose to a spell checker, and reStructuredText reference names that end in an underscore. For the correct spelling of a Rubin term, the contributor page points at the glossary the observatory already keeps, and the rule for writers is the same as the pass: "If a flagged word is actually a typo, fix it in the source instead of accepting it."

You can read the whole file in [accept.txt](https://github.com/lsst/rsp_lsst_io/blob/HEAD/styles/config/vocabularies/RSP/accept.txt).

## How it runs

In three places, and none of them can fail.

Locally, `tox -e vale` installs Vale and Docutils, syncs the Google package, and lints `docs/`. Vale reads reStructuredText through `rst2html`, so Docutils goes wherever Vale does.

The Google package is synced on each run and ignored by Git; only the config, the RSP style, and the vocabulary are committed.

On a pull request, a job runs the Vale GitHub Action with `filter_mode: added` and `fail_on_error: false`. The first setting puts the annotations only on lines the pull request changed.

The job also sets `continue-on-error`, and its comment explains why `fail_on_error` isn't enough on its own:

```yaml
- name: Run Vale
  uses: errata-ai/vale-action@v2
  # Vale is advisory: annotations should appear on the PR, but the
  # check must stay green. fail_on_error alone isn't enough — the
  # action still fails the step when reviewdog exits nonzero (for
  # example when a prose-heavy PR overflows GitHub's per-step
  # annotation cap), so tolerate any step failure outright.
  continue-on-error: true
  with:
    fail_on_error: false
    filter_mode: added
    files: docs
```

<Callout kind="note" title="Fixed in vale-action v3: the annotation limit">

The job pins the action's `@v2`. From `@v3`, reaching GitHub's annotation limit is a warning rather than a failure when `fail_on_error` is `false`, so that setting is enough on its own and `continue-on-error` can go.

</Callout>

Every Monday, the periodic workflow runs Vale over the whole corpus and uploads the output as a `vale-report` artifact, a record of where the docs stand that nobody has to act on.

You can read all three in [ci.yaml](https://github.com/lsst/rsp_lsst_io/blob/HEAD/.github/workflows/ci.yaml), [periodic-ci.yaml](https://github.com/lsst/rsp_lsst_io/blob/HEAD/.github/workflows/periodic-ci.yaml), and [tox.ini](https://github.com/lsst/rsp_lsst_io/blob/HEAD/tox.ini).

## Frozen prose is left alone

<!-- A quotation: the words are the team's own. -->
<!-- vale ai-tells.FigurativeWorth = NO -->

Three paths are excluded: the dated release notes, which are "frozen, not worth re-editing", the rough drafts in the inbox, and the roadmap, whose prose "is aspirational and future-tense by nature". Each excluded section clears `BasedOnStyles` and also switches off every rule the broader section set a level for, and the config explains the pattern before using it:

<!-- vale ai-tells.FigurativeWorth = YES -->

```ini
# These paths are excluded from linting. Vale merges glob sections, so an
# excluded section must both clear BasedOnStyles *and* silence every rule that
# was individually enabled above.

# Historical release/update notes: frozen, not worth re-editing.
[docs/updates/**]
BasedOnStyles =
Google.Will = NO
Google.Units = NO
Google.Ordinal = NO
Google.Exclamation = NO
Google.Contractions = NO
```

The pull request confirms that the excluded paths produce no alerts.

<Callout kind="tip" title="On Vale v3.22.0 or later, this is one line">

Rubin's config predates v3.22.0. Before that release, an empty `BasedOnStyles` cleared a section's styles but kept the rule settings it inherited, so `Google.Will = suggestion` from `[*.{rst,md}]` still ran in `[docs/updates/**]`, and each one had to be switched off again by name. Since v3.22.0, an empty `BasedOnStyles` clears both, and v3.24.0 added `NONE` as a way to spell it. An excluded path now needs only this:

```ini
[docs/updates/**]
BasedOnStyles = NONE
```

To drop a single inherited setting and keep the rest, set that rule to `UNSET`. See [Starting over](https://docs.vale.sh/keys/basedonstyles#starting-over) for more information.

</Callout>

## Then the pattern moved

Three months later, the same setup arrived in [Documenteer](https://github.com/lsst-sqre/documenteer), the Sphinx tooling Rubin's documentation projects are built with. Its config has the same opening comment, the same thirteen Google changes, and its own two-rule style, `Documenteer.We` and `Documenteer.LinkText`.

The tuning pass there found different noise, and the config records that too: Google's word list prefers "preceding" over "above" and "app" over "application", which are wrong for "the example above" and for Sphinx's application object, so both word-list rules are suggestions. The exclusions are generated files rather than frozen ones: the changelog, the generated API stubs, and the templates.

You can read the whole config in [Documenteer's .vale.ini](https://github.com/lsst-sqre/documenteer/blob/HEAD/.vale.ini).

## Key points

- **Decide whether it's a gate before you write a rule.** Advisory and blocking are different designs, and every later choice follows from which one you picked.
- **Tune against the whole corpus, and record the count.** "190 flags" is a better reason to switch a rule off than "noisy", and it tells the next person what changed.
- **Replace a package rule rather than fight it.** When `Google.We` missed the format, a house rule with the guide's own wording took its place.
- **Build the vocabulary from a spelling pass, and fix the typos it finds.** The file then contains only terms someone decided on.
- **Annotate only changed lines.** On a pull request, a writer sees the findings for the prose they touched and none of the backlog.

Rubin Observatory is on the [adopters page](/adopters) under Academia & public sector.

A commit message has a layout that everyone agrees on. The first line is the subject, a blank line follows, and then comes the body, with the trailers (`Signed-off-by:` and the like) at the end, one per line.

Teams write rules about each part: the subject doesn't end with a period, the body explains why, a breaking change is called out in a footer.

The problem is that none of those parts are markup. There's no `#` in front of the subject and no fence around the trailers, which means that a linter sees the message as a run of lines that all look the same.

A rule can say "no line ends with a period," but it can't say "the subject doesn't," and a rule about trailers has nothing to match against.

As of v3.21.0, Vale reads a plain-text file through a [TextFSM](https://github.com/google/textfsm/wiki/TextFSM) template and turns what it captures into named parts. The first version of this post set that up by hand.

Today there's a package that does it, [Commits](https://github.com/jdkato/commits), and this post is about what it includes, how it compares to the tools it replaces, and what Vale had to change to support it.

## The template

A [View](https://docs.vale.sh/topics/views) is a file in `<StylesPath>/config/views` that tells Vale how to read a file. For a commit message, the View is a template: values to capture, and a small state machine that decides which line is which.

```yaml
# config/views/Commit.yml
engine: textfsm
template: |
  Value Subject (.+)
  Value Gap (.*)
  Value List Body (.*)
  Value List Trailer (.+)

  Start
    ^# -> Next
    ^${Subject} -> Gap

  Gap
    ^${Gap} -> Continue
    ^\s*$$ -> Para
    ^${Body} -> Body

  Body
    ^# -> Next
    ^(?=\s*$$)${Body} -> Para
    ^${Body}

  Para
    ^# -> Next
    ^(?=(?:(?i:breaking[ -]change)|[\w-]+)(?:: | #))${Trailer} -> Trailers
    ^${Body} -> Body

  Trailers
    ^\s*$$ -> Para
    ^${Trailer}
scopes:
  - name: subject
    expr: Subject
  - name: gap
    expr: Gap
  - name: body
    expr: Body
    type: md
  - name: trailer
    expr: Trailer
```

Reading starts in `Start` and follows the message down. The first line is the subject, and the next line is kept as `gap`, whatever it contains, which lets a rule say whether it was blank.

A paragraph that opens with a `Token: value` or `Token #ref` line is a trailer block, and it runs to the next blank line, since the spec says a footer's value "MAY contain spaces and newlines."

Lines starting with `#` are Git's commentary and are read past. The package's copy also ends the read at the scissors line `commit -v` puts before the diff.

The body has `type: md`, so it's parsed as Markdown: a rule scoped to `body` sees paragraphs and inline code the way it does in a `.md` file, and spelling leaves an identifier in backticks alone.

A value the template never fills is still a scope, one empty value at the top of the file. A rule that requires something reports that it's missing at that location.

## The package

Every convention people follow for commit messages is a set of rules about those parts, and Commits includes each as a style: [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), the [Angular](https://github.com/angular/angular/blob/main/contributing-docs/commit-message-guidelines.md) format it came from, [gitmoji](https://gitmoji.dev/specification), [Emoji-Log](https://github.com/ahmadawais/Emoji-Log), Chris Beams's [seven rules](https://cbea.ms/git-commit/), the Linux [kernel's](https://www.kernel.org/doc/html/latest/process/submitting-patches.html) patch format, the [Go](https://go.dev/doc/contribute#commit_messages) project's, and a Jira key.

It also includes the rule sets of the linters: [commitlint](https://commitlint.js.org), [gitlint](https://jorisroovers.com/gitlint/), [committed](https://github.com/crate-ci/committed), [conform](https://github.com/siderolabs/conform), and [commitizen](https://commitizen-tools.github.io/commitizen/), each transcribed rule for rule with its defaults. This allows a team to keep the checks it knows.

<RuleCountChart caption="Eighty-eight rules across fourteen styles. Each rule links to the passage of the document it enforces." />

```ini
StylesPath = styles
Packages = Commits

[COMMIT_EDITMSG]
BasedOnStyles = Commits, Conventional
```

The package brings the section, the View, and `Commits`, which is the core that every convention shares. It requires a blank line after the subject and the imperative mood, and it rejects whitespace at the edges and a subject of `fix` or `wip`.

You name the convention you want beside it. `Conventional` is the spec and nothing else, while `Commitlint` and `Angular` narrow it and are used with it.

The conventions agree more than they differ, and where they say the same thing the rule is written once. A `_shared` directory holds the shared patterns, and a style's rule extends one with its own message, link, level, and limit, a Vale v3.20 feature:

```yaml
# SevenRules/Limit.yml
extends: Commits._shared.SubjectLength
message: 'A subject of %d characters. Shoot for 50; 72 is the hard limit.'
link: https://cbea.ms/git-commit/#limit-50
level: warning
max: 50
```

The limit is a rule parameter, which means that you can set your project's own limit from the config (`Commitlint.HeaderLength[max] = 72`) without touching the rule.

## Coming from commitlint

`@commitlint/config-conventional` is the spec plus a few rules of Angular's, and we can cover it with two styles:

```ini
[COMMIT_EDITMSG]
BasedOnStyles = Commits, Conventional, Commitlint
```

Every rule in commitlint's reference has a counterpart, at the level the config gives it, and the ones config-conventional leaves off are off here too. `Commitlint.References = YES` turns one on, the way the config would.

The [guide](https://github.com/jdkato/commits/blob/main/docs/commitlint.md) maps every rule. There's also one for [gitlint](https://github.com/jdkato/commits/blob/main/docs/gitlint.md), [committed](https://github.com/jdkato/commits/blob/main/docs/committed.md), [conform](https://github.com/jdkato/commits/blob/main/docs/conform.md), and [commitizen](https://github.com/jdkato/commits/blob/main/docs/commitizen.md), each with the config to write and an explanation of what isn't carried over.

The rules that can't be carried over are the ones about what only Git knows: an author, a signature, a diff.

The report can look like the old tool's, too. The package includes output templates, and `--output=commitlint.tmpl` prints commitlint's:

```console
$ vale --output=commitlint.tmpl --path=COMMIT_EDITMSG < .git/COMMIT_EDITMSG
⧗   input: COMMIT_EDITMSG
✖   Start with a type, then a colon: 'fix: ...', 'feat(scope)!: ...'. 'Fixed' is not one. [Conventional.Type]
✖   A subject does not end with a period. [Commitlint.FullStop]
⚠   Write the subject as a command: 'Add', not 'Fixed'. [Commits.Imperative]

✖   found 2 problems, 1 warnings
ⓘ   Get help: https://www.conventionalcommits.org/en/v1.0.0/#specification
```

There's a gitlint form, a committed form, conform's table, and `github.tmpl`, which prints GitHub Actions annotations so that an alert appears on the pull request at its line.

## The hook

A `commit-msg` hook receives the path of the message file. Vale reads it on stdin, and `--path` names the section that applies, since the text has no name of its own:

```sh
#!/bin/sh
# .git/hooks/commit-msg
exec vale --path=COMMIT_EDITMSG < "$1"
```

Vale exits non-zero on an error-level alert, which stops the commit with the alerts on screen. The package's copy adds two things.

The first is that it skips the messages Git writes itself (merges, reverts, and the `fixup!` and `squash!` that autosquash reads), as commitlint does.

The second is for a fresh clone, where the styles aren't there yet. When the `StylesPath` the config names has no `Commits` in it, the hook runs `vale sync` once, which means that the first commit after a clone fetches the package and the later ones don't.

Because the message comes in on stdin, the same line runs in CI on `git log --format=%B -1`, on each commit of a pull request, and on the request's description.

## Speed

To compare the tools, we timed each one on a single message, read from a file the way a hook runs it, on an Apple Silicon Mac. The timings are from hyperfine, with 30 runs after 3 warm-ups. Each tool ran its default Conventional Commits check, and Vale ran the styles that match.

<CommitsSpeedChart caption="Wall-clock time to lint one commit message. The two Rust parsers read the header and stop; everything else does more, and Vale does the most of it." />

Vale's 12 ms is the same with one rule or fifty. A profile shows that 8 ms of that time goes to starting a 43 MB binary that includes tree-sitter grammars for twenty languages. The rest is reading the config and compiling the rules, and the lint itself is under a millisecond.

A run does everything commitlint does in a twentieth of the time. Spelling adds a dictionary load, which none of the other tools need, and takes 85 ms.

Where the lines fall isn't a matter of taste. Dan Luu's [terminal latency](https://danluu.com/term-latency/) measurements found that "when extra latency is A/B tested, people can and do notice latency in the range we're discussing here," tens of milliseconds.

A 2024 [pre-commit-hooks issue](https://github.com/pre-commit/pre-commit-hooks/issues/1069) reports "about 50 ms" a hook adding up to "~600 ms for all the hooks" as sluggish. In addition, [prek](https://prek.j178.dev/benchmark/), a rewrite of pre-commit, benchmarks 13 hooks over 960 files at 135 ms against pre-commit's 1,737 ms and calls the difference the point of the project.

## The tests

Each rule has its cases in a `tests:` block, run in isolation by `vale test`. A rule scoped to `subject` needs the View to have a subject, which is why each case names it:

```yaml
tests:
  - name: before
    format: COMMIT_EDITMSG
    view: Commit
    input: |
      fix: some message.
    want: |
      1:18:Commitlint.FullStop:A subject does not end with a period.
```

That's 265 cases across the 88 rules. The package also runs the other tools' own fixtures: a script pulls the test messages of commitlint, gitlint, commitizen, conform, and committed at a pinned commit, reads the verdict each tool's tests expect, and writes cases asserting that the rule here agrees.

There are sixty-one of those cases, and every one passes. They also caught a real bug in the View: commitlint's `footer-max-line-length` fixture has a footer whose value continues on an unindented second line, which the spec allows and the View was handing back to the body.

<Callout kind="note" title="Two things this put into Vale">

The `view:` key on a test case is new, and on the `v3` branch until the next release; before it, an embedded case couldn't reach a View-scoped rule at all.

In addition, a `conditional` rule miscounted a `(` inside a character class as a capture group, so a `second` written as `^\w+(?:\([^()]*\))?!:` never matched. Both are fixed, with tests.

Linting needs only v3.21.0, while running the package's own suite needs `v3`, which its CI builds.

</Callout>

## Elsewhere

The same approach reads anything that has a fixed layout and no markup: subtitle files, transcripts where only one side is yours to lint, changelogs, `.po` files. The [TextFSM guide](https://docs.vale.sh/guides/textfsm) walks through the template language and two more of those.

The package's [comparison](https://github.com/jdkato/commits/blob/main/docs/comparison.md) has the feature table, and [how it works](https://github.com/jdkato/commits/blob/main/docs/how-it-works.md) the rest of the mechanics.
