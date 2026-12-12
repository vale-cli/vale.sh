import type { Chapter } from '../course';

const config = `StylesPath = styles
MinAlertLevel = suggestion

Vocab = Product

[*.md]
BasedOnStyles = Vale
`;

const accept = 'config/vocabularies/Product/accept.txt';
const reject = 'config/vocabularies/Product/reject.txt';

export const vocabulary: Chapter = {
	id: 'vocabulary',
	title: 'Vocabulary and spelling',
	summary:
		"Teaching Vale a project's words, the words it rejects, and the text it should leave alone.",
	docs: [
		{ title: 'Vocabularies', href: 'https://docs.vale.sh/keys/vocabularies' },
		{ title: 'spelling', href: 'https://docs.vale.sh/checks/spelling' },
		{ title: 'Styles', href: 'https://docs.vale.sh/topics/styles#the-built-in-style' }
	],
	exercises: [
		{
			kind: 'read',
			id: 'vocabulary/what',
			title: "A project's own words",
			body: `The built-in \`Vale\` style checks spelling against an American English dictionary. Every project has words the dictionary doesn't: a product name, an API, a term of the trade.

A **vocabulary** is where a project keeps them. It is a directory under the \`StylesPath\` with two plain-text files, one entry per line:

\`\`\`
styles/
└── config/
    └── vocabularies/
        └── Product/
            ├── accept.txt
            └── reject.txt
\`\`\`

\`Vocab = Product\` in the configuration loads it. A vocabulary belongs to the project, not to a style, and the same terms hold whichever styles run.`
		},
		{
			kind: 'code',
			id: 'vocabulary/accept',
			title: 'Accept a term',
			body: `The product is called Lintwise, and the spelling rule reports its name each time it appears. Add the name to the vocabulary.`,
			styles: { [accept]: '' },
			config,
			text: `Lintwise checks a page as you type.

To install Lintwise, run the installer.
`,
			edit: accept,
			solution: 'Lintwise\n',
			expect: [],
			hint: 'An entry is the term on a line of its own.'
		},
		{
			kind: 'choice',
			id: 'vocabulary/terms',
			title: 'What an accepted term enforces',
			body: `\`accept.txt\` has one entry, \`Lintwise\`. A page then says:

> Open the lintwise settings.

What does Vale report?`,
			options: [
				{
					text: 'Nothing. The term is accepted.',
					feedback:
						'An entry is case-sensitive, and a vocabulary holds a term to the case it is written in.'
				},
				{
					text: 'A spelling error from `Vale.Spelling`.',
					feedback:
						'The term is known, and the spelling rule accepts it. A different rule reports the case.'
				},
				{
					text: 'An error from `Vale.Terms`, with "Lintwise" as the fix.',
					correct: true,
					feedback:
						"Right. `Vale.Terms` reports an accepted term written any other way, and offers the entry's spelling as the fix."
				}
			]
		},
		{
			kind: 'code',
			id: 'vocabulary/case',
			title: 'A term in two cases',
			body: `A name has one right case. An ordinary word doesn't: "observability" starts some sentences and sits in the middle of others.

An entry is a regular expression. Change this one to accept the word with a capital or a small "o".`,
			styles: { [accept]: 'observability\n' },
			config,
			text: `Observability is the first thing a new service needs.

Good observability starts with logs.
`,
			edit: accept,
			solution: '[Oo]bservability\n',
			expect: [],
			hint: 'A character class matches one of the characters inside it: `[Oo]`.'
		},
		{
			kind: 'code',
			id: 'vocabulary/reject',
			title: 'Reject a term',
			body: `\`reject.txt\` is the other half. \`Vale.Avoid\` reports each occurrence of an entry as an error.

The team has agreed that nothing it ships is "seamless". Reject the word.`,
			styles: { [accept]: 'Lintwise\n', [reject]: '' },
			config,
			text: `Lintwise offers a seamless setup.
`,
			edit: reject,
			solution: 'seamless\n',
			expect: [{ line: 1, match: 'seamless', check: 'Vale.Avoid', severity: 'error' }],
			hint: 'An entry is the word on a line of its own.'
		},
		{
			kind: 'code',
			id: 'vocabulary/exceptions',
			title: 'An exception for every rule',
			body: `An accepted term is also an exception for every other rule that runs. A third-party style stops reporting it, and nobody has to edit the style.

This project's style reports words in capitals as shouting. ACME is the company's name. Accept it, and leave the rule as it is.`,
			styles: {
				[accept]: 'Lintwise\n',
				'House/Shouting.yml': `extends: existence
message: "Don't shout: '%s'."
level: warning
tokens:
  - '[A-Z]{4,}'
`
			},
			config: config.replace('BasedOnStyles = Vale', 'BasedOnStyles = Vale, House'),
			text: `Lintwise is made by ACME.

Read this page BEFORE you install it.
`,
			edit: accept,
			solution: 'Lintwise\nACME\n',
			expect: [{ line: 3, match: 'BEFORE', check: 'House.Shouting' }],
			hint: 'Add `ACME` on a line of its own.'
		},
		{
			kind: 'choice',
			id: 'vocabulary/dictionary',
			title: 'A dictionary or a vocabulary',
			body: `A dictionary answers "is this a word?". A vocabulary answers "how do we write it here?".

A project's docs use "failover" as an ordinary word and "PostgreSQL" as a name. Where does each belong?`,
			options: [
				{
					text: 'Both in the vocabulary.',
					feedback:
						'That works for the name. For an ordinary word, a vocabulary entry holds it to one case, and "Failover" at the start of a sentence becomes an error.'
				},
				{
					text: '"failover" in a dictionary, and "PostgreSQL" in the vocabulary.',
					correct: true,
					feedback:
						'Right. A dictionary entry also accepts its capitalized form, which suits an ordinary word. A vocabulary enforces the exact case, which suits a name.'
				},
				{
					text: 'Both in a dictionary.',
					feedback:
						'A dictionary would accept "Postgresql" and "POSTGRESQL" too. A name with a required spelling belongs in a vocabulary, where `Vale.Terms` enforces it.'
				}
			]
		},
		{
			kind: 'code',
			id: 'vocabulary/comment',
			title: 'Leave one passage alone',
			body: `Sometimes the text is right and no entry fits. This page quotes a bug report with its typos, and the quote has to stay as the user wrote it.

A comment in the text switches a rule off from where it is written, and another switches it back on:

\`\`\`markdown
<!-- vale Style.Rule = NO -->
...
<!-- vale Style.Rule = YES -->
\`\`\`

Switch \`Vale.Spelling\` off around the quotation.`,
			styles: { [accept]: 'Lintwise\n' },
			config,
			text: `A user reported the bug last week:

> Lintwise crashd when I opend a large file.

We fixed it in the next release.
`,
			edit: 'text',
			solution: `A user reported the bug last week:

<!-- vale Vale.Spelling = NO -->

> Lintwise crashd when I opend a large file.

<!-- vale Vale.Spelling = YES -->

We fixed it in the next release.
`,
			expect: [],
			keep: ['crashd when I opend', 'We fixed it'],
			hint: 'Put `<!-- vale Vale.Spelling = NO -->` on a line above the quotation and `<!-- vale Vale.Spelling = YES -->` on a line below it, with blank lines between.'
		}
	]
};
