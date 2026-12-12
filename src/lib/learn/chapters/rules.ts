import type { Chapter } from '../course';

// One configuration for the chapter: a single style, on for Markdown.
const config = `StylesPath = styles
MinAlertLevel = suggestion

[*.md]
BasedOnStyles = House
`;

const hedging = `This is arguably the best option, and it appears to be stable.

Arguably, nothing else comes close.
`;

export const rules: Chapter = {
	id: 'rules',
	title: 'Writing rules',
	summary:
		'The parts of a rule, the checks most styles are built from, and the fix a rule can carry.',
	docs: [
		{ title: 'Styles', href: 'https://docs.vale.sh/topics/styles' },
		{ title: 'existence', href: 'https://docs.vale.sh/checks/existence' },
		{ title: 'substitution', href: 'https://docs.vale.sh/checks/substitution' },
		{ title: 'occurrence', href: 'https://docs.vale.sh/checks/occurrence' },
		{ title: 'consistency', href: 'https://docs.vale.sh/checks/consistency' },
		{ title: 'capitalization', href: 'https://docs.vale.sh/checks/capitalization' },
		{ title: 'conditional', href: 'https://docs.vale.sh/checks/conditional' },
		{ title: 'Actions', href: 'https://docs.vale.sh/topics/actions' }
	],
	exercises: [
		{
			kind: 'read',
			id: 'rules/anatomy',
			title: 'A rule is four decisions',
			body: `A rule is one YAML file. Writing one comes down to four decisions:

- Which **check** runs. The check says what kind of thing is wrong: a pattern that must not appear, a word that must be spelled one way, or a count that must not be exceeded. A rule names its check with \`extends\`.
- Which **scope** it runs on. The scope says where to look. The next chapter covers scopes.
- What the **message** says when the rule matches.
- What the **action** is, when there is one right fix.

\`\`\`yaml
extends: existence
message: "Consider removing '%s'."
level: warning
tokens:
  - arguably
\`\`\`

That is a complete rule. \`extends\` and \`message\` are required. \`level\` is \`warning\` unless the rule says otherwise, and the keys after it are arguments to the check.

The file's place gives the rule its name. \`styles/House/Hedging.yml\` is \`House.Hedging\`.`
		},
		{
			kind: 'code',
			id: 'rules/existence',
			title: 'Report a phrase',
			body: `\`existence\` is the most general check. It reports each place one of its \`tokens\` appears.

This rule knows one hedge. Add a second token so that it also reports "appears to be".`,
			styles: {
				'House/Hedging.yml': `extends: existence
message: "Consider removing '%s'."
level: warning
tokens:
  - arguably
`
			},
			config,
			text: hedging,
			edit: 'House/Hedging.yml',
			solution: `extends: existence
message: "Consider removing '%s'."
level: warning
tokens:
  - arguably
  - appears to be
`,
			expect: [
				{ line: 1, match: 'arguably' },
				{ line: 1, match: 'appears to be' }
			],
			hint: '`tokens` is a YAML list. Each phrase goes on a line of its own, after a dash.'
		},
		{
			kind: 'code',
			id: 'rules/ignorecase',
			title: 'Match any case',
			body: `The rule misses the "Arguably" that opens the second paragraph. A pattern matches the case it is written in.

Make the rule match whatever the case.`,
			styles: {
				'House/Hedging.yml': `extends: existence
message: "Consider removing '%s'."
level: warning
tokens:
  - arguably
  - appears to be
`
			},
			config,
			text: hedging,
			edit: 'House/Hedging.yml',
			solution: `extends: existence
message: "Consider removing '%s'."
level: warning
ignorecase: true
tokens:
  - arguably
  - appears to be
`,
			expect: [
				{ line: 1, match: 'arguably' },
				{ line: 1, match: 'appears to be' },
				{ line: 3, match: 'Arguably' }
			],
			hint: '`existence` takes an `ignorecase` key. Set it to `true`.'
		},
		{
			kind: 'choice',
			id: 'rules/boundaries',
			title: 'Where a token matches',
			body: `A rule lists one token:

\`\`\`yaml
extends: existence
message: "Don't use '%s'."
tokens:
  - app
\`\`\`

Which of these does it report?

> Open the app, then start the application.`,
			options: [
				{
					text: 'Both "app" and the "app" in "application".',
					feedback:
						'A list of `tokens` is compiled into one pattern with a word boundary, `\\b`, on each side. The "app" that begins "application" has no boundary after it.'
				},
				{
					text: 'Only the word "app".',
					correct: true,
					feedback:
						'Right. Tokens are wrapped in word boundaries, which is nearly always what a rule about words wants. A pattern that starts or ends in punctuation sets `nonword: true` to drop them.'
				},
				{
					text: 'Neither. A token has to be a regular expression.',
					feedback:
						'A plain word is a regular expression that matches itself. Tokens can be phrases, patterns, or a mix.'
				}
			]
		},
		{
			kind: 'code',
			id: 'rules/message',
			title: 'Say what matched',
			body: `Every alert from this rule reads the same, and a writer has to find the word on their own.

In a message, \`%s\` is replaced by the text that matched. Change the message so that each alert reads \`Consider removing '...'.\`, with the match between the quotes.`,
			styles: {
				'House/Hedging.yml': `extends: existence
message: "Avoid hedging."
level: warning
ignorecase: true
tokens:
  - arguably
  - appears to be
`
			},
			config,
			text: hedging,
			edit: 'House/Hedging.yml',
			solution: `extends: existence
message: "Consider removing '%s'."
level: warning
ignorecase: true
tokens:
  - arguably
  - appears to be
`,
			expect: [
				{ line: 1, match: 'arguably', message: "Consider removing 'arguably'." },
				{ line: 1, match: 'appears to be', message: "Consider removing 'appears to be'." },
				{ line: 3, match: 'Arguably', message: "Consider removing 'Arguably'." }
			],
			hint: 'Write the message as `"Consider removing \'%s\'."`. The double quotes around it let it hold single quotes.'
		},
		{
			kind: 'code',
			id: 'rules/substitution',
			title: 'Name the replacement',
			body: `\`substitution\` reports a phrase and says what to write in its place. Its \`swap\` key maps each phrase to its replacement, and the message gets both: the replacement first, then the match.

Add entries so that the rule suggests "plenty" for "abundance" and "speed up" for "accelerate".`,
			styles: {
				'House/Preferred.yml': `extends: substitution
message: "Consider using '%s' instead of '%s'."
level: warning
ignorecase: true
swap:
  utilize: use
`
			},
			config,
			text: `There is an abundance of ways to accelerate this.

You can also utilize the cache.
`,
			edit: 'House/Preferred.yml',
			solution: `extends: substitution
message: "Consider using '%s' instead of '%s'."
level: warning
ignorecase: true
swap:
  utilize: use
  abundance: plenty
  accelerate: speed up
`,
			expect: [
				{
					line: 1,
					match: 'abundance',
					message: "Consider using 'plenty' instead of 'abundance'."
				},
				{
					line: 1,
					match: 'accelerate',
					message: "Consider using 'speed up' instead of 'accelerate'."
				},
				{ line: 3, match: 'utilize', message: "Consider using 'use' instead of 'utilize'." }
			],
			hint: 'Each entry under `swap` is `observed: expected`, on a line of its own.'
		},
		{
			kind: 'code',
			id: 'rules/regex-key',
			title: 'One entry, several forms',
			body: `A key under \`swap\` is a pattern, and one entry can cover every form of a phrase.

This rule reports "give rise to" and misses "gave rise to". Change the key so that one entry matches both.`,
			styles: {
				'House/Preferred.yml': `extends: substitution
message: "Consider using '%s' instead of '%s'."
level: warning
ignorecase: true
swap:
  give rise to: lead to
`
			},
			config,
			text: `Long builds give rise to shortcuts.

Last year, the shortcuts gave rise to an outage.
`,
			edit: 'House/Preferred.yml',
			solution: `extends: substitution
message: "Consider using '%s' instead of '%s'."
level: warning
ignorecase: true
swap:
  '(?:give|gave) rise to': lead to
`,
			expect: [
				{ line: 1, match: 'give rise to' },
				{ line: 3, match: 'gave rise to' }
			],
			hint: 'A non-capturing group lists alternatives: `(?:give|gave)`. Put the key in single quotes so that YAML reads it as a string.'
		},
		{
			kind: 'code',
			id: 'rules/occurrence',
			title: 'Count something',
			body: `\`occurrence\` counts a pattern in each block its scope names, and reports a block with too many matches or too few.

This rule counts commas in each sentence, and its limit is too generous to report anything. Set the limit so that a sentence with more than three commas is reported.`,
			styles: {
				'House/Commas.yml': `extends: occurrence
message: "More than 3 commas in one sentence."
level: warning
scope: sentence
max: 10
token: ','
`
			},
			config,
			text: `First, second, third, fourth, and fifth. Then, done.
`,
			edit: 'House/Commas.yml',
			solution: `extends: occurrence
message: "More than 3 commas in one sentence."
level: warning
scope: sentence
max: 3
token: ','
`,
			expect: [{ line: 1, match: ',' }],
			hint: '`max` is the most times the token may appear in one sentence.'
		},
		{
			kind: 'code',
			id: 'rules/consistency',
			title: 'One spelling on a page',
			body: `Some choices are fine either way, as long as a page makes one of them. \`consistency\` takes pairs under \`either\`, and reports a page that uses both sides of a pair.

The rule knows one pair. Add a second so that a page can't use both "advisor" and "adviser".`,
			styles: {
				'House/Spelling.yml': `extends: consistency
message: "Inconsistent spelling of '%s'."
level: error
ignorecase: true
either:
  centre: center
`
			},
			config,
			text: `Ask your advisor before you sign.

Your adviser can explain the fees.
`,
			edit: 'House/Spelling.yml',
			solution: `extends: consistency
message: "Inconsistent spelling of '%s'."
level: error
ignorecase: true
either:
  centre: center
  advisor: adviser
`,
			expect: [{ line: 3, match: 'adviser' }],
			hint: 'An entry under `either` is `one spelling: the other`.'
		},
		{
			kind: 'code',
			id: 'rules/capitalization',
			title: 'Case a heading',
			body: `\`capitalization\` checks that the text in its scope is cased the way \`match\` says: \`$title\`, \`$sentence\`, \`$lower\`, or \`$upper\`.

This project writes headings in sentence case, and the rule asks for title case. Change the rule so that it reports the one heading that isn't in sentence case.`,
			styles: {
				'House/Headings.yml': `extends: capitalization
message: "'%s' should be in sentence case."
level: warning
scope: heading
match: $title
`
			},
			config,
			text: `# Getting started with the plugin

## Install the plugin

Run the installer.

## Configure The Theme

Pick a theme.
`,
			edit: 'House/Headings.yml',
			solution: `extends: capitalization
message: "'%s' should be in sentence case."
level: warning
scope: heading
match: $sentence
`,
			expect: [{ line: 7, match: 'Configure The Theme' }],
			hint: 'Set `match` to `$sentence`.'
		},
		{
			kind: 'choice',
			id: 'rules/conditional',
			title: 'One thing requires another',
			body: `\`conditional\` reports a match of \`first\` that has no match of \`second\` before it. This rule requires an acronym to be defined before it is used:

\`\`\`yaml
extends: conditional
message: "'%s' has no definition."
level: error
first: '\\b([A-Z]{3,5})\\b'
second: '(?:\\b[A-Z][a-z]+ )+\\(([A-Z]{3,5})\\)'
\`\`\`

Which acronyms does it report here?

> The World Health Organization (WHO) sets the standard. WHO and the CDC both publish guidance.`,
			options: [
				{
					text: 'WHO and CDC.',
					feedback:
						'"World Health Organization (WHO)" matches `second`, and its capture group is the acronym it defines. Every WHO after it is covered.'
				},
				{
					text: 'CDC only.',
					correct: true,
					feedback:
						'Right. WHO is defined before it is used. CDC matches `first`, and nothing before it matches `second` with CDC in its capture group.'
				},
				{
					text: 'Neither. The page defines an acronym.',
					feedback:
						'A definition covers the acronym it names. The capture group in `second` is what ties a definition to the uses of that one acronym.'
				}
			]
		},
		{
			kind: 'code',
			id: 'rules/action',
			title: 'Carry the fix',
			body: `A rule says what is wrong, and an **action** says what to do about it. An editor applies the action as a quick fix, and an agent applies it without deciding anything.

This rule reports intensifiers, and the fix is always to delete the word. Give the rule the \`remove\` action.`,
			styles: {
				'House/Intensifiers.yml': `extends: existence
message: "Remove '%s'."
level: warning
ignorecase: true
tokens:
  - very
  - really
`
			},
			config,
			text: `The new parser is very fast, and it is really easy to set up.
`,
			edit: 'House/Intensifiers.yml',
			solution: `extends: existence
message: "Remove '%s'."
level: warning
ignorecase: true
action:
  name: remove
tokens:
  - very
  - really
`,
			expect: [
				{ line: 1, match: 'very', fix: '' },
				{ line: 1, match: 'really', fix: '' }
			],
			hint: 'An action is a key of the rule with a `name` under it:\n\n```yaml\naction:\n  name: remove\n```'
		}
	]
};
