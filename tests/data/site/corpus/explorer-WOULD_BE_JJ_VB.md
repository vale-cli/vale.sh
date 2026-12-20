
## Source

```yaml
extends: sequence
message: "Did you mean '%[2]s %[3]s *to* %[4]s'?"
tokens:
  - tag: MD
  - pattern: be
  - tag: JJ
  - tag: VB|VBN
```

## Example


It would <mark title="Did you mean 'be great *to* write'?">be great write</mark> a story.
