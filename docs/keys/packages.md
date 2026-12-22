# Packages

Learn how configuration is shared, installed, and kept up to date.

```ini
StylesPath = styles

Packages = Microsoft, write-good

[*.md]
BasedOnStyles = Microsoft, write-good
```

`Packages` lists what `vale sync` installs into the [`StylesPath`](stylespath.md). A package is a style, a configuration file, or both, published as an archive, and naming it here is all a project has to do to use it. Update the package, run `vale sync` again, and the projects that list it get the new rules.

![One upstream package is inherited by several projects, and a change upstream applies to all of them. Within a project, configuration is layered: the first package is overridden by the second, and local configuration overrides both.](../.gitbook/assets/package.svg)

## [Naming a package](packages.md#naming-a-package)

Each entry in the list is one of four things:

- **A name from the library**, such as `Microsoft`. A name is looked up in the [package library](https://github.com/vale-cli/packages), which the [Package Explorer](https://vale.sh/explorer) is built from, and the URL it records is what gets installed.
- **A URL** to a `.zip` archive.
- **A path to a `.zip` archive** on disk.
- **A path to a directory** laid out like an unpacked archive.

A package's name is the file name of the archive without `.zip`, or the name of the directory, and the archive has to contain one folder with that name. `Google.zip` unpacks to `Google/`. A name that isn't in the library is tried as a path. One that is neither stops the sync, and the error names the library entry it's closest to:

```console
$ vale sync
E103 [sync] Sync failed

'Microsft' is not in the package library, and no file or directory has that name; did you mean 'Microsoft'?
```

A package the library marks as deprecated is still installed, with a warning that names the package to list in its place.

A relative path is read from the directory of the configuration file that names it, for your `.vale.ini` and for a package's own. A path found only from the directory `vale sync` runs in is still used.

## [What sync does](packages.md#what-sync-does)

`vale sync` reads `Packages` from one configuration file, the one the search finds or the one `--config` names, and installs each entry in order. In doing so it:

1. Fetches and unpacks every package before it changes the `StylesPath`. A package that can't be fetched stops the sync and leaves the last one in place.
2. Creates the `StylesPath` if it doesn't exist, and deletes the `.vale-config/` directory inside it.
3. Copies each package's styles into the `StylesPath`. A style already there with the same name is replaced whole, so an installed style is not the place to make edits. When two packages install different styles under one name, the later package's is the one installed, and sync warns about it. Only directories are copied: a `README` or a `.gitignore` beside a package's styles stays with the package.
4. Merges each package's `config/` into yours, one file at a time: a file in the package replaces yours at the same path, and the other files in your vocabulary or dictionary stay.
5. Copies each package's `.vale.ini`, if it has one, into `.vale-config/`, numbered in the order its settings apply. A package that lists packages of its own has those installed too, and their settings apply before its own.
6. Removes the files the last sync installed and this one didn't, such as the styles of a package you took out of `Packages`. Files that sync didn't install are never removed.

A download is tried up to three times when the connection fails or the response is a server error.

Run it after adding a package, and in CI before linting. `--plain-progress` prints a line per package instead of a progress bar, for logs. `--if-needed` skips the sync while `Packages`, your languages, your grammars, and Vale's version are unchanged since the last one, so a package that points to its latest release isn't updated until one of those changes. It runs again when a local package's files change or an installed style is missing.

```console
$ vale sync --plain-progress
Synced Microsoft
Synced write-good
 SUCCESS  Synced 2 package(s) to '/home/me/docs/styles'.
```

## [Shapes](packages.md#shapes)

A package contains a style, a configuration file, or both.

### [A style](packages.md#a-style)

An archive of one style directory:

```console
$ unzip write-good.zip
Archive:  write-good.zip
   creating: write-good/
  inflating: write-good/README.md
  inflating: write-good/Cliches.yml
  inflating: write-good/ThereIs.yml
  inflating: write-good/Weasel.yml
  ...
  inflating: write-good/meta.json
```

The directory is copied into the `StylesPath`, and `BasedOnStyles = write-good` switches it on.

### [A configuration](packages.md#a-configuration)

An archive of a `.vale.ini` alone, which is how support for a markup convention or a site generator is shared:

```console
$ unzip Hugo.zip
Archive:  Hugo.zip
   creating: Hugo/
  inflating: Hugo/.vale.ini
```

The file is installed in `.vale-config/` and is read before your own. Its settings are the base that yours build on, and you don't need to repeat any of them locally.

### [Both](packages.md#both)

A `.vale.ini` beside a `styles/` directory that is a `StylesPath` of its own:

```
MyPackage/
├── .vale.ini
└── styles/
    ├── MyStyle/
    │   └── MyRule.yml
    └── config/
        ├── dictionaries/
        │   └── MyDic.dic
        ├── scripts/
        │   └── MyScript.tengo
        └── vocabularies/
            └── MyVocab/
                ├── accept.txt
                └── reject.txt
```

The directory has to be named `styles`, and it can hold anything a `StylesPath` can, styles and the `config/` directory alike. Its `.vale.ini` refers to it, switches its rules on, and can list further packages:

```ini
# MyPackage/.vale.ini
StylesPath = styles

Packages = proselint

[*.{md,adoc}]
BasedOnStyles = MyStyle
```

On sync, `styles/` is merged into the project's `StylesPath` and the `.vale.ini` goes to `.vale-config/`.

### [A vocabulary](packages.md#a-vocabulary)

{% hint style="info" %}
Requires Vale v3.25.0 or later.
{% endhint %}

A package can include a [vocabulary](vocabularies.md) and turn it on for every file by naming it in `[*]`:

```
MyTerms/
├── .vale.ini
└── styles/
    └── config/
        └── vocabularies/
            └── MyTerms/
                └── accept.txt
```

```ini
# MyTerms/.vale.ini
[*]
Vocab = MyTerms
```

Its terms add to the project's own vocabularies, and its rules, `Vale.MyTerms.Terms` and `Vale.MyTerms.Avoid`, are on for every file. A project can switch them off by name, or drop the vocabulary with `Vocab = NONE` in its own `[*]`:

```ini
[*]
BasedOnStyles = Vale
# Accept the package's terms, but don't enforce their case:
Vale.MyTerms.Terms = NO
```

## [Pinning a version](packages.md#pinning-a-version)

Naming a package installs its latest release. The rules it brings change as the package is updated. To hold a package at a known version, give the release URL in place of the name:

```ini
StylesPath = styles

Packages = https://github.com/vale-cli/Google/releases/download/v0.7.0/Google.zip

[*.md]
BasedOnStyles = Google
```

A style takes its name from the folder inside the archive, so [`BasedOnStyles`](basedonstyles.md) reads the same either way. Only where the package comes from changes. Run `vale sync` again after editing the URL to move to a different version.

Pin a package wherever a new rule arriving on its own would be disruptive, such as in a repository several people write in or a CI job that fails on new alerts. [Stable builds](../guides/stable-builds.md) covers pinning Vale as well, and having a bot propose the updates.

### [Pinning an archive](packages.md#pinning-an-archive)

{% hint style="info" %}
Requires Vale v3.29.0 or later.
{% endhint %}

A release URL specifies a version, but the archive behind it can still be replaced. To install only the exact archive you checked, add its SHA-256 digest to the entry:

```ini
Packages = https://github.com/jdkato/voices/releases/download/v0.2.0/Voices.zip#sha256:3d03b911727a502c5a6c1e9ea5c040ebe115cde0f6f99176d116fd6893080ba9
```

`vale sync` hashes the archive before unpacking it, and stops with an error that lists both digests when they differ, so nothing from a changed archive is installed. A pinned package that needs a newer Vale is an error too: sync never installs a different release in its place, since that would be a different archive.

`vale sync --plain-progress` prints the digest of each archive that isn't pinned, ready to copy:

```console
$ vale sync --plain-progress
Synced Voices (sha256:3d03b911727a502c5a6c1e9ea5c040ebe115cde0f6f99176d116fd6893080ba9)
```

A digest works on a URL, a path to an archive, and a name from the library. However, a library name installs the latest release, and a digest on one stops matching when the package is next released. Directories have no archive to hash and can't be pinned. Vale versions older than v3.29.0 ignore the digest and install the archive unchecked.

[Security and privacy](../topics/security.md) covers what else `vale sync` downloads, and how to point it at a mirror on a machine with no network.

## [Ordering](packages.md#ordering)

Configuration is read in this order: each package's `.vale.ini` in the order `Packages` lists them, then the user-level file, then your project's. See [Layering](../topics/.vale.ini.md#layering).

```ini
Packages = pkg1, pkg2

[*.md]
BasedOnStyles = House
```

A list key such as `BasedOnStyles` gathers every value from every source. The styles `pkg1` and `pkg2` switch on run alongside `House`. Any other key takes the last value read: [`MinAlertLevel`](minalertlevel.md), a rule's level, a parameter, and a switch all end up as your file has them, and `pkg2` has them as it does where your file is silent.

## [The version Vale supports](packages.md#the-version-vale-supports)

{% hint style="info" %}
Requires Vale v3.23.0 or later.
{% endhint %}

A package's `meta.json` names the Vale it needs, as `vale_version`. When the release sync downloads needs a newer Vale than the one running, sync installs the newest release this Vale does support instead, and says so:

```console
$ vale sync
 INFO  'Readability' needs Vale >=3.23.0; this is 3.22.0: installed v0.1.1 instead.
```

If no release supports the running Vale, sync installs the latest one and warns, which is what it always did. The metadata can only improve on that. A package pinned to a release URL is installed as asked, with the same warning when it needs a newer Vale.

This lets a package raise the Vale version it needs without breaking anyone, because an older Vale keeps the last release that worked for it. Sync finds the earlier releases one of two ways:

* **A manifest.** `meta.json` lists the releases, each with its version, the Vale it needs, and its archive URL. Because the URLs can point anywhere, this works on any host. Sync downloads only the release it picks:

  ```json
  {
    "vale_version": ">=3.23.0",
    "releases": [
      {"version": "v0.3.0", "vale_version": ">=3.23.0", "url": "https://example.com/readability/v0.3.0/Readability.zip"},
      {"version": "v0.2.0", "vale_version": ">=2.13.0", "url": "https://example.com/readability/v0.2.0/Readability.zip"}
    ]
  }
  ```

* **The release feed.** Without a manifest, a package served from a GitHub `releases/latest/download` URL has its releases read from the repository's Atom feed, named in `meta.json` as `feed` or derived from the package's URL, and the ten most recent are tried newest first until one fits.

When a package still ends up with a rule this Vale can't compile, because it's pinned or no release fits, Vale skips that rule with a warning and runs the rest:

```console
$ vale README.md
W101 Skipped proselint.LexicalIllusions, which doesn't compile on this Vale; its package may need a newer one: ...
```

This applies only to styles that `vale sync` installed, as recorded in `.vale-config/sync/stamp` in your `StylesPath`. A broken rule in a style of your own still stops the run.

In CI, a run with a skipped rule still passes. Give Vale [`--no-skip`](../topics/cli.md#options) (v3.33.0 or later) to make it fail with exit code 2 and list every rule that doesn't compile. It also fails on a setting for a rule that an update has renamed or removed.

## [Publishing a package](packages.md#publishing-a-package)

A package is a release asset: a `.zip` whose single top-level folder is the package's name, attached to a release of a Git repository. The `releases/latest/download` URL then always points at the newest one. To make a package installable by name, add an entry for it to the [library](https://github.com/vale-cli/packages) in a pull request. The repository's README describes the entry.

## [Version control](packages.md#version-control)

Commit the styles you wrote and the `config/` directory. Everything `vale sync` writes, the installed styles and `.vale-config/`, is rebuilt from `Packages`, so most projects ignore it. Ignoring the whole `StylesPath` is simplest when nothing in it is yours. When some of it is, ignore selectively:

```gitignore
# Ignore the StylesPath except for our own vocabulary.

.github/styles/*
!.github/styles/config/

.github/styles/config/*
!.github/styles/config/vocabularies/

.github/styles/config/vocabularies/*
!.github/styles/config/vocabularies/Base
```

This ignores everything under `.github/styles/` except `.github/styles/config/vocabularies/Base`.
