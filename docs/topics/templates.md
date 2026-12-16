# Templates

Learn how to write an output format of your own.

`--output` takes `CLI`, `line`, or `JSON`, and otherwise the name of a template. A template is a [Go template](https://pkg.go.dev/text/template) that Vale renders with the run's alerts in place of a built-in format.

```sh
vale --output=report.tmpl docs/ > report.txt
```

The value is read as a path first. When no file is there, it is looked up by name on the [`StylesPath`](../keys/stylespath.md), where templates live in `config/templates`.

The exit code is the same as for any other format: `1` when an alert at the `error` level was reported, `0` otherwise, and `--no-exit` turns the first into the second.

## [Formats for continuous integration](templates.md#formats-for-continuous-integration)

The [`Formats`](https://github.com/vale-cli/Formats) package holds the templates most projects need, so a project writes its own only for a format the package doesn't have. Add it to the configuration file's [`Packages`](../keys/packages.md) and run `vale sync`:

```ini
StylesPath = styles

Packages = Formats
```

| Name | Writes | Read by |
| ---- | ------ | ------- |
| `github.tmpl` | An annotation per alert, as a workflow command. | GitHub Actions, which shows each on its line of the pull request. |
| `gitlab.tmpl` | A Code Quality report. | GitLab, as a job's `codequality` report. |
| `junit.tmpl` | JUnit XML, with a suite per file. | Jenkins, CircleCI, Azure Pipelines, and most other runners. |
| `rdjsonl.tmpl` | A diagnostic per line. | [reviewdog](https://github.com/reviewdog/reviewdog), with `-f=rdjsonl`. |
| `sarif.tmpl` | SARIF 2.1.0. | GitHub code scanning and other tools that keep a history of findings. |
| `jsonl.tmpl` | A JSON object per alert, one to a line. | `jq`, scripts, and agents that read alerts one at a time. |
| `summary.tmpl` | A Markdown table per file, then the totals. | A job summary or a pull request comment. |

```sh
vale sync
vale --output=gitlab.tmpl docs/ > gl-code-quality-report.json
```

Each escapes a message for the format it writes, so a quote or an angle bracket in one leaves the report valid. A suggestion is a notice in `github.tmpl`, `info` in `gitlab.tmpl`, and a test that passes in `junit.tmpl`.

## [The data](templates.md#the-data)

A template is executed once, with the whole run:

```go
type Data struct {
    Files       []ProcessedFile // every file that had at least one alert
    LintedTotal int             // every file the run read, alerts or not
    Errors      int             // the run's alerts at each level
    Warnings    int
    Suggestions int
}

type ProcessedFile struct {
    Path   string
    Alerts []core.Alert
}
```

A file with no alerts is left out of `Files` and counted in `LintedTotal`, which is how a summary line can say "in 12 files" while ranging over three. `Errors`, `Warnings`, and `Suggestions` require Vale v3.32.0 or later. Each alert has the fields the [JSON output](cli.md#output) shows: `Check`, `Severity`, `Message`, `Description`, `Link`, `Match`, `Line`, `Span`, `Action`, and `Suggestions`. `Span` is a pair of one-based character columns, and both ends are inclusive.

## [The functions](templates.md#the-functions)

A template has Go's [built-in functions](https://pkg.go.dev/text/template#hdr-Functions) and the helpers below. Each helper has the name, the argument order, and the behavior of the [Sprig](http://masterminds.github.io/sprig/) function of that name, so Sprig's reference describes it.

| Group        | Functions                                                                                                                                                                                                                                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Strings      | `trim`, `trimAll`, `trimPrefix`, `trimSuffix`, `upper`, `lower`, `title`, `untitle`, `swapcase`, `initials`, `repeat`, `substr`, `trunc`, `abbrev`, `nospace`, `contains`, `hasPrefix`, `hasSuffix`, `quote`, `squote`, `cat`, `indent`, `nindent`, `wrap`, `wrapWith`, `replace`, `plural`, `snakecase`, `kebabcase`, `camelcase`, `toString`, `toStrings`, `join`, `split`, `splitn`, `splitList`, `sortAlpha` |
| Patterns     | `regexMatch`, `regexFind`, `regexFindAll`, `regexReplaceAll`, `regexReplaceAllLiteral`, `regexSplit`, `regexQuoteMeta`                                                                                                                                                                                                                                                                  |
| Numbers      | `add`, `add1`, `sub`, `mul`, `div`, `mod`, `max`, `min`, `biggest`, `addf`, `add1f`, `subf`, `mulf`, `divf`, `maxf`, `minf`, `floor`, `ceil`, `round`, `int`, `int64`, `float64`, `atoi`, `until`, `untilStep`                                                                                                                                                                          |
| Lists        | `list`, `tuple`, `first`, `last`, `rest`, `initial`, `append`, `push`, `prepend`, `concat`, `reverse`, `uniq`, `has`, `without`, `compact`, `slice`, `chunk`                                                                                                                                                                                                                            |
| Dictionaries | `dict`, `get`, `set`, `unset`, `hasKey`, `keys`, `values`, `pluck`, `pick`, `omit`, `merge`, `mergeOverwrite`, `dig`                                                                                                                                                                                                                                                                    |
| Defaults     | `default`, `empty`, `coalesce`, `ternary`, `all`, `any`, `fail`                                                                                                                                                                                                                                                                                                                        |
| JSON         | `toJson`, `toPrettyJson`, `toRawJson`, `fromJson`                                                                                                                                                                                                                                                                                                                                      |
| Encoding     | `b64enc`, `b64dec`, `sha1sum`, `sha256sum`, `sha512sum`, `uuidv4`                                                                                                                                                                                                                                                                                                                      |
| Dates        | `now`, `date`, `dateInZone`, `htmlDate`, `htmlDateInZone`, `toDate`, `dateModify`, `unixEpoch`, `ago`, `duration`                                                                                                                                                                                                                                                                      |
| Paths        | `base`, `dir`, `ext`, `clean`, `isAbs`, `osBase`, `osDir`, `osExt`, `osClean`, `osIsAbs`                                                                                                                                                                                                                                                                                               |
| Types        | `kindOf`, `kindIs`, `typeOf`, `typeIs`, `deepEqual`                                                                                                                                                                                                                                                                                                                                    |
| Versions     | `semver`, `semverCompare`                                                                                                                                                                                                                                                                                                                                                              |

A template has no function that reads the environment, a file, or the network. The path functions work on the text of a path.

Vale adds these:

| Name          | Argument(s)      | Description                                                                                                                                     |
| ------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `red`         | `string`         | The string in red.                                                                                                                              |
| `yellow`      | `string`         | The string in yellow.                                                                                                                           |
| `blue`        | `string`         | The string in blue.                                                                                                                             |
| `underline`   | `string`         | The string underlined.                                                                                                                          |
| `newTable`    | `bool`           | A table with no borders that writes to standard output. The argument says whether cell text wraps.                                                   |
| `addRow`      | `Table, []string` | The table with the row appended. Returns the table, so it chains.                                                                              |
| `renderTable` | `Table`          | Print the table, with a blank line before and after, and empty it for reuse.                                                                    |
| `jsonEscape`  | `string`         | The string escaped for use inside a JSON string literal, without the surrounding quotes.                                                        |

The colors and the underline are terminal escapes, so a template meant to be redirected to a file should leave them out. `--no-color` disables them for a run.

## [Examples](templates.md#examples)

### [Customizing the default output](templates.md#customizing-the-default-output)

The following example re-implements Vale’s default output style using a template.

```go
{{- /* Range over the linted files */ -}}

{{- range .Files}}
{{$table := newTable true}}

{{- .Path | underline | indent 1 -}}

{{- /* Range over the file's alerts */ -}}

{{- range .Alerts -}}

{{- $error := .Severity | blue -}}
{{- if eq .Severity "error" -}}
    {{- $error = .Severity | red -}}
{{- else if eq .Severity "warning" -}}
    {{- $error = .Severity | yellow -}}
{{- end}}

{{- $loc := printf "%d:%d" .Line (index .Span 0) -}}
{{- $row := list $loc $error .Message .Check | toStrings -}}

{{- $table = addRow $table $row -}}
{{end -}}

{{- $table = renderTable $table -}}
{{end}}
{{- $f := len .Files -}}
{{- .Errors}} {{"errors" | red}}, {{.Warnings}} {{"warnings" | yellow}} and {{.Suggestions}} {{"suggestions" | blue}} in {{$f}} {{$f | plural "file" "files"}}.
```

### [Creating a RDJSONL template](templates.md#creating-a-rdjsonl-template)

The `Formats` package has this format as `rdjsonl.tmpl`. The following example is a template of the same kind, to adapt when a project needs the format written another way. It converts Vale’s output to [RDJSONL](https://github.com/reviewdog/reviewdog?tab=readme-ov-file#reviewdog-diagnostic-format-rdformat), which you can then pass to [Reviewdog](https://github.com/reviewdog/reviewdog) to display on pull request. This can be useful when the [Vale action](https://github.com/vale-cli/vale-action) is not suitable for your workflow.

```go
{{- /* Range over the linted files */ -}}

{{- range .Files}}

{{- $path := .Path -}}

{{- /* Range over the file's alerts */ -}}

{{- range .Alerts -}}

{{- $error := "" -}}
{{- if eq .Severity "error" -}}
    {{- $error = "ERROR" -}}
{{- else if eq .Severity "warning" -}}
    {{- $error = "WARNING" -}}
{{- else -}}
    {{- $error = "INFO" -}}
{{- end}}

{{- /* Variables setup */ -}}

{{- $line := printf "%d" .Line -}}
{{- $start := index .Span 0 -}}
{{- $end := add (index .Span 1) 1 -}}
{{- $check := printf "%s" .Check -}}
{{- $message := printf "%s" .Message -}}

{{- /* Output */ -}}

{"message": "{{ $message | jsonEscape }}", "location": {"path": "{{ $path }}", "range": {"start": {"line": {{ $line }}, "column": {{ $start }}}, "end": {"line": {{ $line }}, "column": {{ $end }}}}}, "severity": "{{ $error }}", "code": {"value": "{{ $check | jsonEscape }}"{{ if .Link }}, "url": "{{ .Link | jsonEscape }}"{{ end }}}}
{{end -}}
{{end -}}
```

When adapting this, note that Reviewdog reads a range, so giving it the end of the span (`Span` is inclusive, and Reviewdog's end is not) is what underlines the match rather than pointing at its first character. And Reviewdog counts columns in UTF-8 bytes where Vale counts characters, so the two agree only until a line picks up its first multi-byte character. Converting between them needs the source line, which a template can't read.

### [Creating a SARIF template](templates.md#creating-a-sarif-template)

The `Formats` package has this format as `sarif.tmpl`, and the template below is the one it holds. It converts Vale's output to [SARIF](https://sarifweb.azurewebsites.net/), the format that [GitHub code scanning](https://docs.github.com/en/code-security/code-scanning/integrating-with-code-scanning/uploading-a-sarif-file-to-github), GitLab, and Azure DevOps read. Unlike a pull request comment, an alert reported this way persists: it has a history, and someone can dismiss it with a reason.

```bash
$ vale --output=sarif.tmpl . > vale.sarif
```

In a GitHub workflow, hand the file to `upload-sarif`:

```yaml
- name: Upload to code scanning
  uses: github/codeql-action/upload-sarif@v3
  with:
    sarif_file: vale.sarif
```

SARIF measures columns in characters, as Vale's `Span` does, and the positions are used unchanged. And SARIF asks for each rule to be described once, which [`dict`](http://masterminds.github.io/sprig/dicts.html) and `set` collect in a pass over the alerts before any output.

```go
{{- /* Collect the rules that fired, so that each is described once. */ -}}
{{- $rules := dict -}}
{{- range .Files -}}
{{- range .Alerts -}}
{{- $_ := set $rules .Check (dict "link" .Link "text" .Description) -}}
{{- end -}}
{{- end -}}
{
  "$schema": "https://json.schemastore.org/sarif-2.1.0.json",
  "version": "2.1.0",
  "runs": [
    {
      "tool": {
        "driver": {
          "name": "Vale",
          "informationUri": "https://vale.sh",
          "rules": [
{{- $first := true -}}
{{- range $id, $rule := $rules }}
{{ if not $first }},{{ end }}            {
              "id": "{{ $id | jsonEscape }}",
              "shortDescription": {"text": "{{ if $rule.text }}{{ $rule.text | jsonEscape }}{{ else }}{{ $id | jsonEscape }}{{ end }}"}
              {{- if $rule.link }},
              "helpUri": "{{ $rule.link | jsonEscape }}"
              {{- end }}
            }
{{- $first = false -}}
{{- end }}
          ]
        }
      },
      "results": [
{{- $first = true -}}
{{- range .Files -}}
{{- $path := .Path -}}
{{- range .Alerts }}
{{ if not $first }},{{ end }}        {
          "ruleId": "{{ .Check | jsonEscape }}",
          "level": "{{ if eq .Severity "error" }}error{{ else if eq .Severity "warning" }}warning{{ else }}note{{ end }}",
          "message": {"text": "{{ .Message | jsonEscape }}"},
          "locations": [
            {
              "physicalLocation": {
                "artifactLocation": {"uri": "{{ $path | jsonEscape }}"},
                "region": {
                  "startLine": {{ .Line }},
                  "startColumn": {{ index .Span 0 }},
                  "endColumn": {{ add (index .Span 1) 1 }},
                  "snippet": {"text": "{{ .Match | jsonEscape }}"}
                }
              }
            }
          ]
        }
{{- $first = false -}}
{{- end -}}
{{- end }}
      ]
    }
  ]
}
```
