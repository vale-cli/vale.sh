import type { Chapter } from '../course';

const config = `StylesPath = styles
MinAlertLevel = suggestion

[*.md]
BasedOnStyles = House
`;

export const agents: Chapter = {
	id: 'agents',
	title: 'AI and agents',
	summary:
		'Holding what a model writes to a voice, giving an assistant fixes it can apply, and running Vale beside an AI reviewer.',
	docs: [
		{ title: 'Agents', href: 'https://docs.vale.sh/guides/agents' },
		{ title: 'AI review', href: 'https://docs.vale.sh/guides/ai-review' },
		{ title: 'Agent setup', href: 'https://docs.vale.sh/guides/agent-setup' },
		{ title: 'MCP', href: 'https://docs.vale.sh/guides/mcp' }
	],
	exercises: [
		{
			kind: 'read',
			id: 'agents/three-places',
			title: 'Where an agent meets Vale',
			body: `An AI assistant meets Vale in three places:

- **What it writes.** A draft can be checked against a voice, and the style is enforced on every draft instead of remembered.
- **What it reads.** \`AGENTS.md\`, \`CLAUDE.md\`, and skills are prose files in a repository, and can be linted like any other.
- **What it runs.** Vale is a tool an assistant can set up and run, from the command line or through its built-in MCP server, \`vale mcp\`.

A writing prompt usually has a persona, a set of constraints, and guardrails about where the constraints don't apply. The constraints, such as "no hedging" or "sentences under 25 words", are a linter written as prose. The guardrails, such as "none of this applies inside code", are what Vale does by reading the markup.`
		},
		{
			kind: 'choice',
			id: 'agents/prompt-or-rule',
			title: 'A prompt or a rule',
			body: `A system prompt tells a model: "Never write 'delve'." The same constraint can be a Vale rule. What does the rule add?`,
			options: [
				{
					text: 'Nothing. The model already follows the prompt.',
					feedback:
						'A model follows a constraint most of the time, and reports that it did every time. Nothing checks the draft.'
				},
				{
					text: 'A check with the same result every time, at no cost until a draft breaks it.',
					correct: true,
					feedback:
						'Right. A prompt is paid for on every request, and a rule runs only on the draft. An exit code is a fact, where "I followed the style" is a claim.'
				},
				{
					text: 'A better persona for the model.',
					feedback:
						'The persona is the part a prompt does well. A rule is for the constraints, which can be checked.'
				}
			]
		},
		{
			kind: 'code',
			id: 'agents/tells',
			title: 'Words a model reaches for',
			body: `A voice starts with the phrases it never uses. This rule reports one inflated phrase. Add two more that the draft uses: "rich tapestry" and "it's worth noting that".`,
			styles: {
				'House/Inflated.yml': `extends: existence
message: "'%s' is filler. Say the thing."
level: error
ignorecase: true
tokens:
  - delve into
`
			},
			config,
			text: `Let's delve into the release. It's worth noting that the cache is new.

The plugins form a rich tapestry of options.
`,
			edit: 'House/Inflated.yml',
			solution: `extends: existence
message: "'%s' is filler. Say the thing."
level: error
ignorecase: true
tokens:
  - delve into
  - rich tapestry
  - it's worth noting that
`,
			expect: [
				{ line: 1, match: 'delve into' },
				{ line: 1, match: "It's worth noting that" },
				{ line: 3, match: 'rich tapestry' }
			],
			hint: 'Add each phrase as an entry under `tokens`.'
		},
		{
			kind: 'code',
			id: 'agents/budget',
			title: 'A habit with a budget',
			body: `Some habits are fine once and a tell in bulk. The writing this voice is modeled on never has more than one em dash in a paragraph.

The rule allows one, and it counts by sentence, which lets a paragraph of three sentences have three. Count by paragraph.`,
			styles: {
				'House/Dashes.yml': `extends: occurrence
message: "More than one em dash in a paragraph."
level: warning
scope: sentence
max: 1
token: '—'
`
			},
			config,
			text: `The cache is new—and fast. The parser is old—but stable. The docs are thin—for now.

The release is due next week.
`,
			edit: 'House/Dashes.yml',
			solution: `extends: occurrence
message: "More than one em dash in a paragraph."
level: warning
scope: paragraph
max: 1
token: '—'
`,
			expect: [{ line: 1, match: '—' }],
			hint: 'Change the scope to `paragraph`.'
		},
		{
			kind: 'code',
			id: 'agents/fix',
			title: 'A fix an assistant can apply',
			body: `When an alert carries a fix, an assistant applies it without deciding anything, and a correction doesn't cost a second draft.

A \`substitution\` rule already knows the replacement for each entry. Give this rule the \`replace\` action, which carries the replacement with the alert.`,
			styles: {
				'House/Plain.yml': `extends: substitution
message: "Use '%s' instead of '%s'."
level: error
ignorecase: true
swap:
  utilize: use
  leverage: use
  in order to: to
`
			},
			config,
			text: `You can utilize the cache in order to leverage faster builds.
`,
			edit: 'House/Plain.yml',
			solution: `extends: substitution
message: "Use '%s' instead of '%s'."
level: error
ignorecase: true
action:
  name: replace
swap:
  utilize: use
  leverage: use
  in order to: to
`,
			expect: [
				{ line: 1, match: 'utilize', fix: 'use' },
				{ line: 1, match: 'in order to', fix: 'to' },
				{ line: 1, match: 'leverage', fix: 'use' }
			],
			hint: 'Add the action as a key of the rule:\n\n```yaml\naction:\n  name: replace\n```'
		},
		{
			kind: 'choice',
			id: 'agents/hook',
			title: 'What the hook hands back',
			body: `In Claude Code, the Vale plugin installs a hook that lints each prose file as the assistant writes it, and hands the alerts back in the same turn.

By default, which alerts does the assistant get?`,
			options: [
				{
					text: 'Every alert.',
					feedback:
						"A project's warnings and suggestions are advisory by its own choice, and the hook respects that unless its `level` setting is widened."
				},
				{
					text: 'Errors only.',
					correct: true,
					feedback:
						"Right. A rule that has to hold on every draft is set to `error`. For a style whose rules are advisory on purpose, such as a voice, the plugin's `level` setting widens the hook to `warning` or `suggestion`."
				},
				{
					text: 'None. The hook only fails the edit.',
					feedback:
						'The hook hands back the alerts themselves, with their messages and fixes, which is what lets the assistant correct the draft.'
				}
			]
		},
		{
			kind: 'choice',
			id: 'agents/split',
			title: 'Splitting a style guide',
			body: `Vale and an AI reviewer are built for different checks. To split a style guide between them, ask of each rule whether a person could check it without reading for meaning.

Which of these belongs to Vale?`,
			options: [
				{
					text: '"Lead with what the reader can do."',
					feedback:
						'This needs a reader. A rule matches a pattern, and "leads with the right thing" isn\'t one.'
				},
				{
					text: '"Write *sign in*, not *login*, as a verb."',
					correct: true,
					feedback:
						'Right. It names exact words, and a `substitution` rule checks it the same way every time, in seconds, on every push.'
				},
				{
					text: '"One idea per paragraph."',
					feedback: 'Counting ideas takes judgment. Give this one to the reviewer.'
				}
			]
		},
		{
			kind: 'choice',
			id: 'agents/move',
			title: 'When a check should move',
			body: `On every pull request, the AI reviewer leaves the same comment: "Avoid *e.g.* in running text." What should the team do?`,
			options: [
				{
					text: 'Nothing. The reviewer is doing its job.',
					feedback:
						'It is, slowly and at a cost per run, and it may miss one. A comment that repeats is a sign that the check has a pattern.'
				},
				{
					text: 'Write a Vale rule for it.',
					correct: true,
					feedback:
						'Right. A check with a pattern is instant, free, and the same every time as a rule. The move goes the other way too: a rule that people keep switching off needs judgment, and belongs with the reviewer.'
				},
				{
					text: "Add the comment to the reviewer's instructions in capitals.",
					feedback:
						'The reviewer already catches it. A louder instruction costs tokens on every run and still gives no guarantee.'
				}
			]
		},
		{
			kind: 'choice',
			id: 'agents/spelling',
			title: 'An assistant and a spelling alert',
			body: `An assistant sets up Vale in a repository, and the first run reports the product's name as a spelling error on every page. What is the right fix?`,
			options: [
				{
					text: 'Switch `Vale.Spelling` off.',
					feedback: 'That silences the name and every real typo with it.'
				},
				{
					text: 'Add the name to a vocabulary.',
					correct: true,
					feedback:
						'Right. A term that trips spell check belongs in a vocabulary. The name is accepted, its case is enforced, and the spelling rule stays on for everything else.'
				},
				{
					text: 'Wrap each use of the name in a code span.',
					feedback:
						'That hides the name from Vale by changing how the page reads. The page is right, and the configuration should say so.'
				}
			]
		}
	]
};
