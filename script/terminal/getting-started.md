## Getting Started With The CLI

Simply run `just lint` before you push.
In Continuous Integration (CI), the same
check runs on every pull request.

To login, open the login page. CI posts
results to the SDK dashboard and sends an
e-mail when a check fails.

```sh
# simply lint every page
vale docs/
```

You'll get another email when it passes.
Then read [Fixing alerts](#fixing-alerts).
