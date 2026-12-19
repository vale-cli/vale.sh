# Stable builds

Learn how to keep a CI run from changing its verdict on files nobody touched.

A build that passed yesterday and fails today, with no change to the docs, has picked up something new. These parts of a Vale setup change on their own:

| What changes | Why | What pins it |
| :-- | :-- | :-- |
| Vale | CI installs the newest release | A version number where CI installs Vale |
| A package's rules | `Packages = Google` installs the package's latest release | A release URL in `Packages` |
| A package's archive | A release's file can be replaced | A digest on the URL |

Pin each one, then let a bot propose the updates. An update then arrives as a pull request with its own CI run, and any new alerts show up there instead of on someone else's change.

## [Pin Vale](stable-builds.md#pin-vale)

A new release can change what a rule matches, so CI and every contributor should run the same one. [Installing Vale with a project](../topics/installation.md#installing-vale-with-a-project) covers the ways to declare a version in the repository.

The GitHub Action installs the newest Vale unless told otherwise. Give it a version:

```yaml
- uses: vale-cli/vale-action@v3
  with:
    version: 3.32.0
```

## [Pin your packages](stable-builds.md#pin-your-packages)

A name in [`Packages`](../keys/packages.md) installs whatever the package released last, so a rule added upstream reports on your next sync. Give the release URL in place of the name:

```ini
StylesPath = styles

Packages = https://github.com/vale-cli/Google/releases/download/v0.8.0/Google.zip, \
           https://github.com/vale-cli/write-good/releases/download/v0.5.2/write-good.zip

[*.md]
BasedOnStyles = Google, write-good
```

Each package's page in the [Package Explorer](https://vale.sh/explorer) prints this line for its current release.

A package that lists packages of its own installs those at whatever its `.vale.ini` names. If one of them is listed by name, it still follows the latest release.

To also hold a package to the exact archive you reviewed, add its digest. See [Pinning an archive](../keys/packages.md#pinning-an-archive).

## [Let a bot propose updates](stable-builds.md#let-a-bot-propose-updates)

A pin that nobody updates leaves you on old rules and an old Vale. [Keeping Vale up to date](../topics/installation.md#keeping-vale-up-to-date) sets up Renovate or Dependabot for the files that pin Vale.

Both bots skip `.vale.ini` and the action's `version` input. Renovate tracks them once you add [custom managers](https://docs.renovatebot.com/modules/manager/regex/). Dependabot has no equivalent, so with it you update these two pins by hand.

### [Packages](stable-builds.md#packages)

This reads every GitHub release URL in a `.vale.ini` and opens a pull request when the repository publishes a newer release:

```json
{
  "$schema": "https://docs.renovatebot.com/renovate-schema.json",
  "extends": ["config:recommended"],
  "customManagers": [
    {
      "customType": "regex",
      "managerFilePatterns": ["/(^|/)\\.vale\\.ini$/"],
      "matchStrings": [
        "https://github\\.com/(?<depName>[^/\\s]+/[^/\\s]+)/releases/download/(?<currentValue>[^/\\s]+)/"
      ],
      "datasourceTemplate": "github-releases"
    }
  ]
}
```

Renovate changes the tag in the URL and nothing else. On a URL that ends in a digest, the pull request's sync fails with both digests in the error. Copy the new one into the pull request once you've looked at the release.

### [The action's version](stable-builds.md#the-actions-version)

Mark the input with a comment that says where its versions come from:

```yaml
- uses: vale-cli/vale-action@v3
  with:
    # renovate: datasource=github-releases depName=vale-cli/vale
    version: 3.32.0
```

Then add a second entry to `customManagers`. Vale's tags start with `v` and the input doesn't, which is what `extractVersionTemplate` accounts for:

```json
{
  "customType": "regex",
  "managerFilePatterns": ["/^\\.github/workflows/[^/]+\\.ya?ml$/"],
  "matchStrings": [
    "# renovate: datasource=(?<datasource>\\S+) depName=(?<depName>\\S+)\\s+version: [\"']?(?<currentValue>[^\"'\\s]+)"
  ],
  "extractVersionTemplate": "^v(?<version>.*)$"
}
```

## [Reading an update](stable-builds.md#reading-an-update)

When an update's pull request goes red, the new alerts are the release's changes applied to your docs. Handle each rule that reported in one of these ways:

* **Fix the text.** The rule is right, and the alerts are few.
* **Lower or switch off the rule** in `.vale.ini`, when it doesn't fit your docs. See [`BasedOnStyles`](../keys/basedonstyles.md).
* **Stay on the old release** by closing the pull request, when you can't take on the changes yet.

To see what an update reports before you merge it, try it locally. Change the URL or the version, then run `vale sync` and lint as usual.
