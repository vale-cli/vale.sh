# Actions

Learn how a rule includes its own fix, and where that fix appears.

## [A fix beside the finding](actions.md#a-fix-beside-the-finding)

A rule says what is wrong, and an action says what to do about it: the matched text becomes this instead. It is the part of a rule that an editor can apply with one keystroke, and that an agent can act on without deciding anything.

```yaml
extends: existence
message: "Don't use end punctuation in headings."
scope: heading
nonword: true
action:
  name: edit
  params:
    - trim_right
    - '.?!'
tokens:
  - '\w+[.?!]$'
```

Vale resolves the action when the rule matches, not when someone asks for the fix. Each alert includes both the recipe, `Action`, and the answer, `Suggestions`:

```json
{
  "Action": { "Name": "edit", "Params": ["trim_right", ".?!"] },
  "Suggestions": ["Overview"],
  "Check": "House.HeadingPunctuation",
  "Message": "Don't use end punctuation in headings.",
  "Match": "Overview.",
  "Line": 3,
  "Span": [3, 11]
}
```

The one exception is spelling. Ranking a dictionary against a word is real work. Suggestions from a spelling rule are computed only when an editor requests them, and the `Suggestions` list is empty in lint output.

## [The message](actions.md#the-message)

A message with two placeholders gets the match first and the fix second:

```yaml
message: "'%s' should be '%s'."
```

A rule whose action yields several suggestions sees them joined: `'colour' should be 'color or colors'`. A rule with no action gets the match alone, and a second placeholder is left empty.

## [The actions](actions.md#the-actions)

| Name                             | Description                                                                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| [`replace`](../fixes/replace.md) | One or more replacements written into the rule. [`substitution`](../checks/substitution.md) and [`capitalization`](../checks/capitalization.md) fill them in from their own entries.             |
| [`remove`](../fixes/remove.md)   | Delete the match.                                                                                                                    |
| [`edit`](../fixes/edit.md)       | Run the match through a pipeline of operations: rewriting, trimming, wrapping, and casing.                                           |
| [`convert`](../fixes/convert.md) | Change the case of the match.                                                                                                        |
| [`suggest`](../fixes/suggest.md) | Compute the replacements: spelling suggestions from the active dictionaries, or a Tengo script of your own.                           |

An `edit` with several steps is written as a list of lists, one per operation, and the result of each is the input to the next:

```yaml
action:
  name: edit
  params:
    - [trim_right, '!']
    - [lower]
    - [wrap, '`']
```

An argument can also refer to what the rule matched: `$1` is the first capture group of the token that matched, and `$0` is the whole match. A `replace` written as `'$2, $1'` reorders a name without a pattern of its own. See [the token's groups](../fixes/edit.md#the-tokens-groups).

Actions are checked when the rule loads. An unknown name, a missing parameter, an `edit` operation Vale does not have, or a `suggest` script that is not on disk is reported as an `E201` error pointing at the rule file before the rule ever matches.

A `replace` action respects [`matchcase`](styles.md#the-header): with it set, `A-OK` written into the rule still suggests `a-ok` for `a ok`. The other actions produce their text from the match itself and keep its case.

## [Fixes in the CLI and editors](actions.md#fixes-in-the-cli-and-editors)

**The CLI** shows it in the message, as above, and in JSON output as `Suggestions`. `vale fix` works on files and folders (Vale v3.34.0 or later):

| Command                       | Description                                                                                   |
| ----------------------------- | --------------------------------------------------------------------------------------------- |
| `vale fix docs`               | Show each fix, marked `safe` or `ask`, without writing it. Add `--output=JSON` for a script. |
| `vale fix --apply docs`       | Make the safe fixes, and list the rest.                                                       |
| `vale fix --apply --all docs` | Make the others too, except spelling suggestions and alerts with several replacements.        |

A safe fix keeps the words and changes only their case, punctuation, spacing, or formatting. Contracting a "not", such as `does not` to `doesn't`, is safe too. Any other fix is marked `ask`, since a word removed or replaced can change the meaning.

**Editors** get the fix as a quick fix through [`vale-ls`](../guides/lsp.md): a replacement to choose from, or a deletion. A `remove` applied from an editor takes one neighboring space with the word, so a deletion does not leave two behind.
