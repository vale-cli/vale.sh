# consistency

Learn about the consistency extension point.

| Name         | Type    | Description                                                       |
| ------------ | ------- | ----------------------------------------------------------------- |
| `nonword`    | `bool`  | Removes the default word boundaries (`\b`).                       |
| `ignorecase` | `bool`  | Makes all matches case-insensitive.                               |
| `either`     | `map`   | A map of `option 1: option 2` pairs of which only one may appear. |
| `first`      | `bool`  | Keeps a file to the option it uses first, and reports each place the other appears. |
| `options`    | `map`   | The ways of writing one thing, each with a name, in place of `either`. |
| `prefer`     | `string`| The name of the option every file must use, whichever it uses first. |
| `as`         | `map`   | The text of each option, for a fix. |

`consistency` will ensure that a key and its value (e.g., “advisor” and “adviser”) don’t both occur in its scope.

```yaml
extends: consistency
message: "Inconsistent spelling of '%s'."
level: error
ignorecase: true

# We only want one of these to appear.
either:
  advisor: adviser
  centre: center
```

The first spelling to appear sets the expectation, and each later use of the other one is flagged:

> Ask your advisor. The centre has an adviser too.

```bash
test.md:1:37:style.Consistency:Inconsistent spelling of 'adviser'.
```

## [Keeping the first](consistency.md#keeping-the-first)

{% hint style="info" %}
Requires Vale v3.30.0 or later.
{% endhint %}

By default, a rule reports every block that contains either spelling once both have been seen. With `first`, the option a file uses first is the one it keeps. The other is reported each place it appears:

```yaml
extends: consistency
message: "Use one marker for lists on a page."
level: warning
nonword: true
first: true
scope: 'raw & doc(ul)'
either:
  '^[ \t]*-(?=[ \t])': '^[ \t]*\*(?=[ \t])'
```

## [More than two options](consistency.md#more-than-two-options)

`either` compares pairs. `options` names each way of writing one thing, however many there are. A file keeps the one it uses first, and each place another appears is reported:

```yaml
# styles/House/ListMarker.yml
extends: consistency
message: "Use one marker for lists."
level: warning
nonword: true
scope: raw
options:
  dash: '^-(?= )'
  asterisk: '^\*(?= )'
  plus: '^\+(?= )'
```

`prefer` names the option every file must use, whichever it uses first. A configuration sets it as it sets any [parameter](../topics/.vale.ini.md#parameters):

```ini
House.ListMarker[prefer] = dash
```

For a fix, `as` gives the text of each option. An [action](../topics/actions.md) reads the one the file keeps as `$kept`, so one fix serves whichever that is:

```yaml
as:
  dash: '-'
  asterisk: '*'
  plus: '+'
action:
  name: edit
  params:
    - regex
    - '[-*+]$'
    - '$kept'
```
