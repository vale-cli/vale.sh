import type { Chapter } from '../course';

const config = `StylesPath = styles
MinAlertLevel = suggestion

[*.md]
BasedOnStyles = House
`;

const hedging = (scope: string) => `extends: existence
message: "Consider removing '%s'."
level: warning
ignorecase: true
${scope}tokens:
  - perhaps
  - it seems
`;

const quoted = `# Perhaps a better cache

Perhaps the cache is the problem.

> It seems fast enough to me.
`;

const section = 'doc(section:has(> h2:contains("Recommendation")))';

export const scopes: Chapter = {
	id: 'scopes',
	title: 'Scopes',
	summary:
		'Pointing a rule at headings, links, sentences, or one section of a page, and keeping it out of the rest.',
	docs: [
		{ title: 'Scopes', href: 'https://docs.vale.sh/topics/scopes' },
		{ title: 'IgnoredScopes', href: 'https://docs.vale.sh/keys/ignoredscopes' },
		{ title: 'occurrence', href: 'https://docs.vale.sh/checks/occurrence' }
	],
	exercises: [
		{
			kind: 'read',
			id: 'scopes/what',
			title: 'Vale reads markup',
			body: `Vale is markup aware. It reads a file into the pieces a reader would recognize, such as headings, paragraphs, list items, and links, and a rule says which of those pieces it applies to. That choice is the rule's **scope**.

Every file becomes a sequence of blocks. Each block has a scope made of parts joined by dots, which say what the block is and where it came from. A list item in a Markdown file is \`text.list.md\`.

A rule's \`scope\` is a selector over those parts. A rule with no \`scope\` runs on \`text\`, which is nearly everything. Code blocks and code spans are skipped unless a rule's scope includes them.

The parts are the same in every markup format, and a rule written for Markdown headings applies to AsciiDoc headings too.`
		},
		{
			kind: 'code',
			id: 'scopes/heading',
			title: 'Only the headings',
			body: `This rule is meant to stop headings from ending in punctuation. It has no scope, and it reports the end of every paragraph too.

Point the rule at headings.`,
			styles: {
				'House/HeadingPunctuation.yml': `extends: existence
message: "Don't end a heading with punctuation."
level: warning
nonword: true
tokens:
  - '[a-z][.?!]$'
`
			},
			config,
			text: `# Install the plugin.

Run the installer, then restart the editor.

## What next?

Pick a theme.
`,
			edit: 'House/HeadingPunctuation.yml',
			solution: `extends: existence
message: "Don't end a heading with punctuation."
level: warning
nonword: true
scope: heading
tokens:
  - '[a-z][.?!]$'
`,
			expect: [
				{ line: 1, match: 'n.' },
				{ line: 5, match: 't?' }
			],
			hint: 'Add a `scope` key to the rule: `scope: heading`.'
		},
		{
			kind: 'choice',
			id: 'scopes/parts',
			title: 'How a selector matches',
			body: `A selector matches a block when all of the selector's parts appear in the block's scope. The order of the parts doesn't matter, and the selector doesn't have to name all of them.

A list item in a Markdown file has the scope \`text.list.md\`. Which selector does **not** match it?`,
			options: [
				{
					text: '`list`',
					feedback: 'This matches. `list` is one of the parts of `text.list.md`.'
				},
				{
					text: '`md.list`',
					feedback:
						'This matches. Both parts appear in `text.list.md`, and the order they are written in is irrelevant.'
				},
				{
					text: '`heading.md`',
					correct: true,
					feedback:
						'Right. `md` is one of its parts and `heading` is not, and a selector needs all of its parts to appear.'
				}
			]
		},
		{
			kind: 'code',
			id: 'scopes/level',
			title: 'One level of heading',
			body: `A heading's scope also says its level. \`heading.h1\` is the first-level headings, and \`heading.h2\` the second.

This project writes a page's title in title case and its other headings in sentence case. The rule holds every heading to title case. Narrow it to the page's title.`,
			styles: {
				'House/Title.yml': `extends: capitalization
message: "'%s' should be in title case."
level: warning
scope: heading
match: $title
`
			},
			config,
			text: `# Getting started with the plugin

## Install the plugin

Run the installer.

## Pick a theme

Choose one from the list.
`,
			edit: 'House/Title.yml',
			solution: `extends: capitalization
message: "'%s' should be in title case."
level: warning
scope: heading.h1
match: $title
`,
			expect: [{ line: 1, match: 'Getting started with the plugin' }],
			hint: 'Add the level to the selector: `scope: heading.h1`.'
		},
		{
			kind: 'code',
			id: 'scopes/link',
			title: 'The text of a link',
			body: `Inline elements have scopes of their own: \`link\`, \`strong\`, \`emphasis\`, and \`code\`.

A link that reads "here" says nothing about where it goes. This rule is meant to catch that, and it reports the word in ordinary sentences too. Scope it to link text.`,
			styles: {
				'House/LinkText.yml': `extends: existence
message: "Don't use '%s' as link text."
level: error
ignorecase: true
tokens:
  - here
  - this page
`
			},
			config,
			text: `Put the configuration file here, beside the README.

For the options it takes, click [here](https://example.com/options).

The [installation guide](https://example.com/install) covers the rest.
`,
			edit: 'House/LinkText.yml',
			solution: `extends: existence
message: "Don't use '%s' as link text."
level: error
ignorecase: true
scope: link
tokens:
  - here
  - this page
`,
			expect: [{ line: 3, match: 'here' }],
			hint: 'The text inside a link has the scope `link`.'
		},
		{
			kind: 'choice',
			id: 'scopes/code-spans',
			title: 'What prose rules skip',
			body: `A page has this sentence, and the project runs a spelling rule:

\`\`\`markdown
Set \`max_retrys\` to 3 before you retry.
\`\`\`

Vale doesn't report \`max_retrys\`. Why?`,
			options: [
				{
					text: 'The spelling rule ignores words with underscores.',
					feedback:
						'The rule never sees the word. Text inside a code span is left out before any rule runs.'
				},
				{
					text: 'Code spans are skipped by default.',
					correct: true,
					feedback:
						'Right. `IgnoredScopes` defaults to `code`, `tt`, and `kbd`, and code blocks are skipped too. A rule that wants the text of a code span declares `scope: code`.'
				},
				{
					text: 'The spelling rule only runs on headings.',
					feedback: 'A spelling rule runs on all prose. What it skips here is the code span.'
				}
			]
		},
		{
			kind: 'code',
			id: 'scopes/negation',
			title: 'Everywhere but one place',
			body: `A scope that starts with \`~\` is negated: the rule runs on every block the selector does **not** match.

A blockquote holds someone else's words, and this project doesn't edit them. Keep the hedging rule out of blockquotes.`,
			styles: { 'House/Hedging.yml': hedging('') },
			config,
			text: quoted,
			edit: 'House/Hedging.yml',
			solution: hedging('scope: ~blockquote\n'),
			expect: [
				{ line: 1, match: 'Perhaps' },
				{ line: 3, match: 'Perhaps' }
			],
			hint: 'A blockquote has the scope `blockquote`. Negate it: `scope: ~blockquote`.'
		},
		{
			kind: 'code',
			id: 'scopes/chain',
			title: 'Two conditions at once',
			body: `\`&\` chains selectors, and a block has to satisfy all of them. A YAML list of scopes is the other way around: a block has to satisfy any one entry.

The team has decided that headings may hedge as well. Keep the rule out of blockquotes and out of headings.`,
			styles: { 'House/Hedging.yml': hedging('scope: ~blockquote\n') },
			config,
			text: quoted,
			edit: 'House/Hedging.yml',
			solution: hedging("scope: '~blockquote & ~heading'\n"),
			expect: [{ line: 3, match: 'Perhaps' }],
			hint: 'Chain the two negations: `~blockquote & ~heading`.'
		},
		{
			kind: 'code',
			id: 'scopes/sentence',
			title: 'A sentence at a time',
			body: `Some scopes name units of prose that Vale builds itself: \`sentence\`, \`paragraph\`, and \`summary\`, the document's prose as one block.

This rule limits the "and"s in a sentence to two. It counts by paragraph, and it reports a paragraph of three short sentences. Count by sentence.`,
			styles: {
				'House/Ands.yml': `extends: occurrence
message: "More than two 'and's in one sentence."
level: warning
scope: paragraph
max: 2
token: '\\band\\b'
`
			},
			config,
			text: `Install the plugin and restart. Open a file and save it. Check the log and the output.

The plugin reads the file and parses it and lints it and reports what it found.
`,
			edit: 'House/Ands.yml',
			solution: `extends: occurrence
message: "More than two 'and's in one sentence."
level: warning
scope: sentence
max: 2
token: '\\band\\b'
`,
			expect: [{ line: 3, match: 'and' }],
			hint: 'Change the scope to `sentence`.'
		},
		{
			kind: 'code',
			id: 'scopes/selection',
			title: 'One section of a page',
			body: `A \`doc(...)\` term selects elements of the page with a CSS selector. Before the selector runs, Vale wraps each heading and what follows it in a \`section\` element, which is how a selector can name a section of a page.

This selects the section opened by a second-level heading that says "Recommendation":

\`\`\`
${section}
\`\`\`

Beside another scope, a \`doc(...)\` term narrows that scope to the blocks inside the element. Hedging is fine in this report's analysis and not in its recommendation. Narrow the rule to sentences in the Recommendation section.`,
			styles: { 'House/Hedging.yml': hedging('scope: sentence\n') },
			config,
			text: `# Cache review

## Analysis

Perhaps the cache is the problem. The numbers are not conclusive.

## Recommendation

It seems we should replace the cache.
`,
			edit: 'House/Hedging.yml',
			solution: hedging(`scope: 'sentence & ${section}'\n`),
			expect: [{ line: 9, match: 'It seems' }],
			hint: `Chain the two with \`&\`, in single quotes so that YAML reads it as one string: \`'sentence & ${section}'\`.`
		},
		{
			kind: 'code',
			id: 'scopes/missing',
			title: 'A section that has to be there',
			body: `Alone, a \`doc(...)\` term makes the element the block: its text is gathered and linted once. A selection that matches nothing is still a block, empty, on line one.

The project's other file is a rule built on that. It counts the characters of the Decision section and requires at least one, which reports a page with no such section.

This time the rule is right and the page is wrong. Fix the page.`,
			styles: {
				'House/Decision.yml': `extends: occurrence
message: "A decision record has a Decision section."
level: error
scope: 'doc(section:has(> h2:contains("Decision")))'
token: '(?s).'
min: 1
`
			},
			config,
			text: `# Use a shared cache

## Context

Each service keeps its own cache, and they disagree.
`,
			edit: 'text',
			solution: `# Use a shared cache

## Context

Each service keeps its own cache, and they disagree.

## Decision

We will move every service to one shared cache.
`,
			expect: [],
			keep: ['## Context', 'they disagree'],
			hint: 'Add a second-level heading that says "Decision", with a sentence under it.'
		}
	]
};
