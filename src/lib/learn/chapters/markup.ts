import type { Chapter } from '../course';

const config = `StylesPath = styles
MinAlertLevel = suggestion

[*.md]
BasedOnStyles = House
`;

export const markup: Chapter = {
	id: 'markup',
	title: 'Markup',
	summary:
		'Rules about the page as it is written: its markers, its layout, its links, and its code blocks.',
	docs: [
		{ title: 'Markup', href: 'https://docs.vale.sh/topics/markup' },
		{ title: 'Scopes', href: 'https://docs.vale.sh/topics/scopes' },
		{ title: 'metric', href: 'https://docs.vale.sh/checks/metric' },
		{ title: 'URLs', href: 'https://docs.vale.sh/topics/urls' }
	],
	exercises: [
		{
			kind: 'read',
			id: 'markup/as-written',
			title: 'The page as the author typed it',
			body: `Vale reads markup to find the prose in it, and most rules are about that prose. Some rules are about the markup itself: how a heading is written, which marker a list uses, or whether a code block names its language. A rule like that needs the page as the author typed it.

\`raw\` beside a \`doc(...)\` selection gives a rule that, one block at a time:

| Scope | The rule reads |
| ----- | -------------- |
| \`doc(h2)\` | The prose of each second-level heading: \`Install Vale\`. |
| \`raw & doc(h2)\` | Each second-level heading as written: \`## Install **Vale**\`. |
| \`raw\` | The whole file, as one block. |

No new kind of rule is involved. The checks from the earlier chapters work on these scopes, and an alert is reported on the line and column the match is written on.`
		},
		{
			kind: 'code',
			id: 'markup/raw-heading',
			title: 'Read the markers',
			body: `This project doesn't use bold in headings. The rule looks for a pair of \`**\` markers in second-level headings, and it reports nothing: its scope reads each heading's prose, and the markers aren't prose.

Change the scope so that the rule reads the headings as written.`,
			styles: {
				'House/HeadingBold.yml': `extends: existence
message: "Don't use bold in a heading."
level: warning
nonword: true
scope: 'doc(h2)'
tokens:
  - '\\*\\*.+?\\*\\*'
`
			},
			config,
			text: `# Setup

## Install **Vale**

Run the installer. It is **not** a long wait.

## Pick a style
`,
			edit: 'House/HeadingBold.yml',
			solution: `extends: existence
message: "Don't use bold in a heading."
level: warning
nonword: true
scope: 'raw & doc(h2)'
tokens:
  - '\\*\\*.+?\\*\\*'
`,
			expect: [{ line: 3, match: '**Vale**' }],
			hint: "Put `raw` beside the selection: `'raw & doc(h2)'`."
		},
		{
			kind: 'choice',
			id: 'markup/raw-alone',
			title: 'The whole file, or its blocks',
			body: `A rule reports trailing spaces:

\`\`\`yaml
extends: existence
message: "Remove the trailing space."
nonword: true
scope: raw
tokens:
  - '[ \\t]+$'
\`\`\`

It also reports lines inside code blocks, where a trailing space can be part of an example. How do you keep it out of them?`,
			options: [
				{
					text: 'Nothing is needed. Vale skips code blocks.',
					feedback:
						'Vale skips code blocks when it reads prose. `raw` alone is the whole file as one string, code blocks included.'
				},
				{
					text: "Scope it to `'raw & ~doc(pre)'`.",
					correct: true,
					feedback:
						'Right. Beside a `doc(...)` term, `raw` is narrowed to blocks, and a negated selection leaves the code blocks out.'
				},
				{
					text: 'Scope it to `text`.',
					feedback:
						'`text` is the prose, with its markup read away. A trailing space is part of the page as written, and a prose scope never sees it.'
				}
			]
		},
		{
			kind: 'code',
			id: 'markup/blank-before',
			title: 'Lines and gaps',
			body: `Some rules are about layout, not characters. A block as written has counts that a \`metric\` formula reads by name: \`blank_before\` and \`blank_after\` are the blank lines around it, and \`first\` is 1 when nothing is written before it.

A formula that is a comparison is the whole test, and the rule reports each block it is true of. This rule wants a blank line before every heading, and it reports the page's title too, which has nothing above it. Exempt the first block.`,
			styles: {
				'House/HeadingSpace.yml': `extends: metric
message: "Put a blank line before a heading."
level: warning
scope: 'raw & doc(:heading)'
formula: blank_before < 1
`
			},
			config,
			text: `# Setup

Install the plugin first.
## Configure

Pick a theme.

## Run

Start the plugin.
`,
			edit: 'House/HeadingSpace.yml',
			solution: `extends: metric
message: "Put a blank line before a heading."
level: warning
scope: 'raw & doc(:heading)'
formula: blank_before < 1 && first == 0
`,
			expect: [{ line: 4, match: '' }],
			hint: 'Add a second condition with `&&`: the block is not the first one, `first == 0`.'
		},
		{
			kind: 'choice',
			id: 'markup/skip-level',
			title: 'A count for headings',
			body: `Headings have counts of their own: \`heading_level\` is the heading's level, and \`heading_prev\` the level of the heading before it, or 0 for the page's first.

\`\`\`yaml
extends: metric
message: "Don't skip a heading level."
scope: 'raw & doc(:heading)'
formula: heading_prev > 0 && heading_level > heading_prev + 1
\`\`\`

Which heading does the rule report?

\`\`\`markdown
# Guide
## Install
#### On Windows
## Configure
\`\`\``,
			options: [
				{
					text: '`## Install`',
					feedback:
						'It follows a first-level heading, and a second-level one is the next level down.'
				},
				{
					text: '`#### On Windows`',
					correct: true,
					feedback:
						'Right. Its level is 4 and the heading before it is level 2, which skips level 3.'
				},
				{
					text: '`## Configure`',
					feedback:
						'Going back up is not a skip. The formula only reports a heading more than one level deeper than the one before it.'
				}
			]
		},
		{
			kind: 'code',
			id: 'markup/url',
			title: "A page's data",
			body: `A link's target isn't prose, and prose rules pass over it. Vale collects it, with the rest of a page's data, under the \`meta\` scope:

| Scope | Holds |
| ----- | ----- |
| \`meta.class.url\` | A link's target. |
| \`meta.class.image\` | An image's source. |
| \`meta.class.language\` | The language of a code block. |

This rule is meant to report links to plain \`http\` addresses. It runs on prose and finds nothing. Point it at link targets.`,
			styles: {
				'House/Https.yml': `extends: existence
message: "Link to the 'https' address."
level: warning
nonword: true
tokens:
  - '^http://'
`
			},
			config,
			text: `Read the [installation guide](http://example.com/install) first.

The [reference](https://example.com/reference) lists every option.
`,
			edit: 'House/Https.yml',
			solution: `extends: existence
message: "Link to the 'https' address."
level: warning
nonword: true
scope: meta.class.url
tokens:
  - '^http://'
`,
			expect: [{ line: 1, match: 'http://' }],
			hint: 'Add `scope: meta.class.url`.'
		},
		{
			kind: 'code',
			id: 'markup/language',
			title: 'What a code block is missing',
			body: `A fence with no language is an empty block where it is written, and an \`occurrence\` rule with \`min: 1\` reports what is missing.

The rule here is right. Fix the page.`,
			styles: {
				'House/Language.yml': `extends: occurrence
message: "Name the language of this code block."
level: warning
scope: meta.class.language
min: 1
token: '\\S'
`
			},
			config,
			text: `Download the styles:

\`\`\`
vale sync
\`\`\`
`,
			edit: 'text',
			solution: `Download the styles:

\`\`\`bash
vale sync
\`\`\`
`,
			expect: [],
			keep: ['vale sync', 'Download the styles'],
			hint: 'A fence names its language right after the opening backticks. This one is `bash`.'
		},
		{
			kind: 'code',
			id: 'markup/list-marker',
			title: 'One marker for lists',
			body: `Markdown accepts \`-\`, \`*\`, and \`+\` for a list, and a page that mixes them is harder to edit. This rule reads each list as written and reports a marker that isn't \`-\`.

Fix the page.`,
			styles: {
				'House/ListMarker.yml': `extends: existence
message: "Use '-' for a list."
level: warning
nonword: true
scope: 'raw & doc(ul)'
tokens:
  - '^[ \\t]*[*+](?= )'
`
			},
			config,
			text: `Before you start:

- Install the plugin.
* Pick a theme.
+ Restart the editor.
`,
			edit: 'text',
			solution: `Before you start:

- Install the plugin.
- Pick a theme.
- Restart the editor.
`,
			expect: [],
			keep: ['Install the plugin', 'Pick a theme', 'Restart the editor'],
			hint: 'Start each item with `-`.'
		}
	]
};
