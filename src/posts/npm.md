---
title: 'Vale is on npm'
description: 'Each Vale release is published to npm as @vale-cli/vale: the prebuilt binary for your platform as a dev dependency, with no install script, and functions for linting from Node.'
date: '2026-12-11'
release: 'v3.31.0'
draft: false
tags: ['tutorials', 'releases']
motif: 'npm'
imageAlt: 'A terminal installing @vale-cli/vale as a dev dependency, then running npx vale on a docs folder, with one error reported.'
---

Since v3.30.0, each release of Vale is also published to npm as [`@vale-cli/vale`](https://www.npmjs.com/package/@vale-cli/vale): the prebuilt binary for your platform, installed as a dev dependency, with a small JavaScript library beside it.

Many of the projects that use Vale are documentation sites built with Node, and until now they had to install it some other way (Homebrew, a Docker image, or a download step in CI).

The problem is that the version then lives outside of the project. Two contributors can lint the same page with two releases of Vale, and nothing in the repository says which one is right.

In order to gain a better understanding of what the package does, we're going to add Vale to a small documentation project and lint it from the command line and from a script.

## Installing

We add the package the way we'd add any other development tool:

```console
$ npm install --save-dev @vale-cli/vale

added 2 packages, and audited 3 packages in 1s

found 0 vulnerabilities
```

The package version is the Vale release it installs, so our `package.json` now says which Vale the project uses:

```json
"devDependencies": {
  "@vale-cli/vale": "^3.30.0"
}
```

As you can see above, npm added two packages. The first is `@vale-cli/vale` itself, and the second is the binary for the machine we're on:

```console
$ ls node_modules/@vale-cli
vale
vale-darwin-arm64
```

There's one of these platform packages for each of macOS, Linux, and Windows (on both x64 and arm64), and npm installs only the one that matches.

This means there's no install script and no download from GitHub. The binary comes from the npm registry like any other dependency, so it installs under `--ignore-scripts`, under `pnpm` at its default settings, and through a registry mirror.

## Running Vale

The package puts `vale` where `npx` (and any script in `package.json`) can find it:

```console
$ npx vale --version
vale version 3.30.0
```

We'll give the project a short configuration that uses the `write-good` package:

```ini
StylesPath = styles
MinAlertLevel = suggestion

Packages = write-good

[*.md]
BasedOnStyles = Vale, write-good
```

Our documentation is one page, `docs/intro.md`, with a single sentence in it: "The the setup is very easy."

When we sync the package and run Vale, we get the alerts we'd see from any other install:

```console
$ npx vale sync
$ npx vale docs/

 docs/intro.md
 3:1   error       'the' is repeated!         Vale.Repetition
 3:15  suggestion  Try to avoid using 'is'.   write-good.E-Prime
 3:18  warning     'very' can weaken meaning  write-good.Adverbs
 3:18  warning     'very' is a weasel word!   write-good.Weasel

✖ 1 error, 2 warnings and 1 suggestion in 1 file.
```

From here, a `"lint:docs": "vale docs/"` entry under `scripts` gives every contributor (and the CI job) the same command and the same version of Vale.

## From JavaScript

The package also exports a few functions, which is useful when the documentation build is already a Node script. `lint` takes files or directories, and `lintText` takes a string:

```js
// check.mjs
import { lint, lintText } from '@vale-cli/vale';

const results = await lint(['docs/']);
for (const [path, alerts] of Object.entries(results)) {
  for (const a of alerts) {
    console.log(`${path}:${a.Line}:${a.Span[0]} ${a.Severity} ${a.Check}`);
  }
}

const alerts = await lintText('This is very good.', { ext: '.md' });
console.log(alerts.map((a) => a.Message));
```

Both use the `.vale.ini` that Vale finds from the current directory, and both return the alerts as Vale's JSON output describes them:

```console
$ node check.mjs
docs/intro.md:3:1 error Vale.Repetition
docs/intro.md:3:15 suggestion write-good.E-Prime
docs/intro.md:3:18 warning write-good.Adverbs
docs/intro.md:3:18 warning write-good.Weasel
[
  "Try to avoid using 'is'.",
  "'very' can weaken meaning",
  "'very' is a weasel word!"
]
```

A call resolves whether or not Vale found errors, which leaves it to the script to decide what should fail a build. A runtime error (such as a missing configuration file) rejects with a `ValeError` that has Vale's own error code.

The rest of the command line is there too. `fixFiles`, for example, writes each fix that has only one possible replacement:

```js
// fix.mjs
import { fixFiles } from '@vale-cli/vale';

console.log(JSON.stringify(await fixFiles(['docs/']), null, 2));
```

When we run it on our page, it reports one fix applied:

```console
$ node fix.mjs
[
  {
    "Path": "docs/intro.md",
    "Applied": 1,
    "Skipped": []
  }
]
```

The repeated word is gone from the page, and the alerts that need a writer's judgment are still there for us to make.

## Staying up to date

Because the version is an ordinary entry in `package.json`, the tools that already update a project's dependencies will update Vale too. [Dependabot and Renovate](https://docs.vale.sh/topics/installation) both open a pull request when a new release is published, with nothing extra to configure.

## Conclusion

The npm package doesn't change what Vale does, but it does change where Vale lives: in the project, at a version the repository records, installed by the command contributors already run.

The [installation guide](https://docs.vale.sh/topics/installation) covers the other ways to install Vale, including the equivalent package on PyPI.

If you run into any problems using the package, please [open an issue](https://github.com/vale-cli/vale/issues/new/choose) on GitHub.
