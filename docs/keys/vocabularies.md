# Vocabularies

Learn how a project keeps its own terms: the ones every style should accept, and the ones none should.

```ini
StylesPath = styles

Vocab = Product

[*.md]
# The built-in Vale style has the rules a vocabulary feeds:
# Vale.Terms, Vale.Avoid, and Vale.Spelling.
BasedOnStyles = Vale, Microsoft
```

A vocabulary is a directory at `<StylesPath>/config/vocabularies/<name>/` with two plain-text files, `accept.txt` and `reject.txt`, each holding one entry per line. `Vocab` names the ones to load:

```
styles/
├── Microsoft/
└── config/
    └── vocabularies/
        ├── Product/
        │   ├── accept.txt
        │   └── reject.txt
        └── Marketing/
            ├── accept.txt
            └── reject.txt
```

A vocabulary belongs to the project, not to a style, so the same terms hold whichever styles run, and switching styles doesn't mean writing them again.

## [What a vocabulary does](vocabularies.md#what-a-vocabulary-does)

| Entry in     | Effect                                                                                                                                   |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `accept.txt` | Every [`existence`](../checks/existence.md), [`substitution`](../checks/substitution.md), [`repetition`](../checks/repetition.md), [`capitalization`](../checks/capitalization.md), [`conditional`](../checks/conditional.md), and [`spelling`](../checks/spelling.md) rule in [`BasedOnStyles`](basedonstyles.md) treats the term as an exception, so a third-party style stops reporting it without being edited. |
| `accept.txt` | `Vale.Spelling` accepts it.                                                                                                              |
| `accept.txt` | `Vale.Terms` reports it written any other way, as an error, with the entry's spelling as the fix.                                        |
| `reject.txt` | `Vale.Avoid` reports each occurrence as an error.                                                                                        |

`Vale.Terms`, `Vale.Avoid`, and `Vale.Spelling` are rules of the built-in `Vale` style, so they run where `Vale` is in `BasedOnStyles`. Without it, the terms are still exceptions for the other styles.

The two files rarely need to overlap. With `JavaScript` in `accept.txt`, `Vale.Terms` already reports `Javascript`, and `reject.txt` doesn't need an entry for it.

## [Vocabularies for a section](vocabularies.md#vocabularies-for-a-section)

{% hint style="info" %}
Requires Vale v3.22.0 or later.
{% endhint %}

A section can set a vocabulary of its own, for the files it matches:

```ini
StylesPath = styles
Vocab = Product

[*]
BasedOnStyles = Vale

[api/*.md]
Vocab = API
```

For files in `api/`, the accepted terms of `API` are added to those of `Product`. Elsewhere, only `Product` applies. Several matching sections add up. A section's vocabulary gets rules of its own, `Vale.API.Terms` and `Vale.API.Avoid`, which run only on that section's files and can be switched off by name like any other rule.

A vocabulary named in `[*]` applies to every file, with rules of its own that are on everywhere. A [package](packages.md#a-vocabulary) uses this to turn on the vocabulary it includes.

`Vocab = NONE` clears the vocabularies named before it at the same level. At the top of the file, it clears the top-level ones from earlier configuration layers, such as a package's. In a section, it clears that section's.

## [File format](vocabularies.md#file-format)

Both files take one entry per line:

```
MongoDB
Node.js
mea culpa
[Oo]bservability
# A comment.
```

An entry is a case-sensitive [regular expression](../guides/regex.md), with two allowances for how terms are written:

* A period matches only a literal period unless the entry uses some other regular-expression construct, so `Node.js` accepts `Node.js` and nothing else.
* The space in a phrase matches a line break as well, so `mea culpa` is found where a paragraph wraps between the two words.

A line beginning with `#` and a space is a comment. `#tag` on its own is an entry.

An alert from `Vale.Terms` offers the entry's spelling as a [fix](../topics/actions.md) when the entry is plain text, and the terms are candidates when a `spelling` rule [suggests](../fixes/suggest.md#spellings) a correction, ahead of the dictionary's own words.

## [vocab.yml](vocabularies.md#vocabyml)

{% hint style="info" %}
Requires Vale v3.32.0 or later.
{% endhint %}

A vocabulary can also hold a `vocab.yml` (or `vocab.yaml`), alone or beside the `.txt` files. Its entries are literal unless they say otherwise, and an entry can carry options:

```yaml
affix: en_US-web          # optional: lets an entry name affix flags
accept:
  - Node.js               # literal: the period is not a wildcard
  - Grafana/M             # Grafana, Grafana's
  - CI\/CD                # a literal slash
  - kubectl: nosuggest
  - GitHub: [ignorecase, nosuggest]
  - '[Oo]nboard': regex
reject:
  - whitelist
```

| Option       | Effect                                                                                                         |
| ------------ | -------------------------------------------------------------------------------------------------------------- |
| `ignorecase` | Matches the term in any case, like `(?i)` in a `.txt` file.                                                    |
| `regex`      | Reads the term as a regular expression, as a `.txt` entry is.                                                  |
| `nosuggest`  | Accepts the term but never offers it as a spelling [suggestion](../fixes/suggest.md#spellings). For `accept` only. |

Before v3.34.0, write options as a map: `kubectl: {nosuggest: true}`. That form still works.

In a file that sets `affix`, an entry written as `word/FLAGS` accepts or rejects every form its Hunspell [affix flags](../guides/hunspell.md) name, as in a `.dic` file. `en_US-web` is the affix file of Vale's built-in dictionary. Any other name is looked up as a `.aff` file in `<StylesPath>/config/dictionaries/`, then in `$DICPATH`. In such a file, write a literal slash as `\/`. From v3.34.0, the flags can go on any one word of a phrase: `data plane/S`, `node/S group`. A `regex` entry takes no flags, so a slash in it is text.

Without `affix`, a slash is always text, so `CI/CD` is accepted as written.

An entry maps to its options, never to another term. A replacement belongs in a [substitution](../checks/substitution.md) rule.

## [Case](vocabularies.md#case)

A vocabulary holds a term to the case it is written in. With `MongoDB` in `accept.txt`, `mongoDB` and `MongoDb` are errors. Two ways to relax that:

* **For one entry**, write the pattern to allow what you mean:

  ```
  (?i)MongoDB
  [Oo]bservability
  ```

  `(?i)` accepts the term in any case, and `[Oo]` accepts two forms of one word.

* **For every entry**, switch the rule off and keep the spelling check, which accepts the terms without enforcing their case:

  ```ini
  [*.md]
  BasedOnStyles = Vale

  Vale.Terms = NO
  ```

## [Dictionaries and vocabularies](vocabularies.md#dictionaries-and-vocabularies)

A [dictionary](../checks/spelling.md#dictionaries) and a vocabulary answer different questions:

| | Dictionary | Vocabulary |
| --- | --- | --- |
| Answers | Is this a word? | How do we write it here? |
| Case | Permissive: a lower-case entry also accepts its capitalized and all-caps forms. | Exact: `Vale.Terms` reports any other case, with a fix. |
| Rejects terms | No | Yes, with `Vale.Avoid` |
| Read by | `spelling` rules | `existence`, `substitution`, `repetition`, `capitalization`, `conditional`, and `spelling` rules, as exceptions |
| Maintained by | Vale, or the dictionary's publisher | Your project |

Put ordinary words, including technical ones like `failover` or `namespace`, in a dictionary or let the built-in one cover them. Put names and terms with a required spelling, like `PostgreSQL` or your product's name, in a vocabulary. A vocabulary accepts them and enforces their case, and its alerts include the fix.

## [Ignore files](vocabularies.md#ignore-files)

An [ignore file](../checks/spelling.md#ignore-files) is a word list one `spelling` rule reads. A vocabulary reaches every rule that takes exceptions, takes regular expressions, and has rules of its own. So the two serve different people:

* **A style's author** ships a `spelling` rule with its own ignore files, for the words the style's subject needs.
* **A style's user** keeps a vocabulary, and needs no ignore files.

## [A rule that reads past the vocabulary](vocabularies.md#a-rule-that-reads-past-the-vocabulary)

An accepted term is an exception for every rule that reads the vocabulary. A rule that has to match one anyway sets `vocab: false`:

```yaml
extends: existence
message: "Link the first mention of '%s' to its docs."
vocab: false
tokens:
  # In the vocabulary, and still matched here.
  - MongoDB
```
