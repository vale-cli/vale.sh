import type { Chapter } from '../course';

// A small style and a page that breaks its rules, shared by the chapter.
const styles = {
	'House/Wordiness.yml': `extends: substitution
message: "Consider using '%s' instead of '%s'."
level: suggestion
ignorecase: true
swap:
  in order to: to
  utilize: use
`,
	'House/Terms.yml': `extends: substitution
message: "Use '%s' instead of '%s'."
level: warning
ignorecase: true
swap:
  e-mail: email
  web site: website
`,
	'House/Hedging.yml': `extends: existence
message: "Consider removing '%s'."
level: warning
ignorecase: true
tokens:
  - perhaps
  - it seems
`
};

const text = `# Getting started

In order to install the plugin, you need a recent browser.

The plugin has a web site and an e-mail list. Perhaps
you will recieve a warning the first time it runs.

To utilize a custom theme, pass its name when you start the plugin.
`;

const config = `StylesPath = styles
MinAlertLevel = suggestion

[*.md]
BasedOnStyles = Vale, House
`;

const all = [
	{ line: 3, match: 'In order to', check: 'House.Wordiness' },
	{ line: 5, match: 'web site', check: 'House.Terms' },
	{ line: 5, match: 'e-mail', check: 'House.Terms' },
	{ line: 5, match: 'Perhaps', check: 'House.Hedging' },
	{ line: 6, match: 'recieve', check: 'Vale.Spelling' },
	{ line: 8, match: 'utilize', check: 'House.Wordiness' }
];

export const firstRun: Chapter = {
	id: 'first-run',
	title: 'A first run',
	summary:
		'What Vale is, the configuration file that switches it on, and how to read and adjust what it reports.',
	docs: [
		{ title: 'Introduction', href: 'https://docs.vale.sh' },
		{ title: 'Quickstart', href: 'https://docs.vale.sh/topics/quickstart' },
		{ title: '.vale.ini', href: 'https://docs.vale.sh/topics/.vale.ini' },
		{ title: 'MinAlertLevel', href: 'https://docs.vale.sh/keys/minalertlevel' }
	],
	exercises: [
		{
			kind: 'read',
			id: 'first-run/what-vale-is',
			title: 'A linter for prose',
			body: `Vale is a command-line tool that brings code-like linting to prose. It checks writing against a style, the way a code linter checks source against a style guide.

Vale isn't a general-purpose writing aid. It doesn't offer any advice of its own. It offers a framework for writing rules and enforcing them, and the rules come from you or from a style you install.

Three things make up a Vale project:

- A **rule** is one YAML file that says what to look for and what to say about it.
- A **style** is a directory of rules.
- A **configuration**, \`.vale.ini\`, says which styles apply to which files.

The exercises in this course run Vale in your browser. Each one gives you a small project and one file of it to edit.`
		},
		{
			kind: 'choice',
			id: 'first-run/no-opinions',
			title: 'What runs by default',
			body: `You install Vale and run it on a README, with a \`.vale.ini\` that sets a \`StylesPath\` and nothing else. What does Vale report?`,
			options: [
				{
					text: 'Spelling mistakes and common grammar errors.',
					feedback:
						"Vale has a built-in style, `Vale`, with a spelling rule in it. It still has to be switched on by name, and Vale doesn't check grammar on its own."
				},
				{
					text: 'Nothing. No style is switched on.',
					correct: true,
					feedback:
						'Right. Vale runs the styles a configuration names, and this one names none. Even the built-in `Vale` style is off until `BasedOnStyles` lists it.'
				},
				{
					text: 'Every rule in every style under the `StylesPath`.',
					feedback:
						'The `StylesPath` is where styles are kept. A style on it does nothing until a section of the configuration lists it in `BasedOnStyles`.'
				}
			]
		},
		{
			kind: 'code',
			id: 'first-run/switch-on',
			title: 'Switch a style on',
			body: `This project has one style, \`House\`, with three rules. The configuration has a section for Markdown files, and the section is empty, which is why Vale reports nothing.

Switch on the built-in \`Vale\` style and the \`House\` style for Markdown files.`,
			styles,
			config: `StylesPath = styles
MinAlertLevel = suggestion

[*.md]
`,
			text,
			edit: 'config',
			solution: config,
			expect: all,
			hint: 'A section lists its styles with `BasedOnStyles`, separated by commas: `BasedOnStyles = Vale, House`.'
		},
		{
			kind: 'choice',
			id: 'first-run/rule-name',
			title: 'Read an alert',
			body: `Each line of Vale's output is one alert:

\`\`\`
 8:4  suggestion  Consider using 'use' instead of 'utilize'.  House.Wordiness
\`\`\`

From left to right: the line and column, the severity, the message, and the rule's name. The name is \`<style>.<rule>\`.

Which part do you need in order to switch this rule off?`,
			options: [
				{
					text: 'The line and column, `8:4`.',
					feedback:
						'That is where the match starts. It changes with every alert, and the configuration has no use for it.'
				},
				{
					text: 'The message.',
					feedback:
						'The message is written for the reader. Two rules can say the same thing, and a rule can change its wording.'
				},
				{
					text: 'The rule name, `House.Wordiness`.',
					correct: true,
					feedback:
						"Right. The name is how a rule is addressed everywhere: in the configuration, in a comment in the text, in a filter, and in Vale's output."
				}
			]
		},
		{
			kind: 'code',
			id: 'first-run/switch-off',
			title: 'Switch a rule off',
			body: `The team has decided that "in order to" and "utilize" are fine. Switch \`House.Wordiness\` off for Markdown files, and leave the rest of the style on.`,
			styles,
			config,
			text,
			edit: 'config',
			solution: `${config}
House.Wordiness = NO
`,
			expect: all.filter((a) => a.check !== 'House.Wordiness'),
			hint: 'Under the section, a key that names a rule sets it: `Style.Rule = NO`.'
		},
		{
			kind: 'choice',
			id: 'first-run/exit-codes',
			title: 'What fails a build',
			body: `A CI job runs \`vale docs/\`. Vale reports 3 warnings, 12 suggestions, and no errors. What happens to the job?`,
			options: [
				{
					text: 'It fails. Vale reported alerts.',
					feedback:
						'Vale exits with a non-zero code only when an alert is an `error`. Warnings and suggestions are printed and the run still succeeds.'
				},
				{
					text: 'It passes. Only an `error` sets a non-zero exit code.',
					correct: true,
					feedback:
						'Right. Severity is how a team decides what blocks a merge and what is advice. Raise a rule to `error` when it has to hold.'
				},
				{
					text: 'It fails on the warnings and passes on the suggestions.',
					feedback:
						'A warning and a suggestion differ in how loudly they are reported. Neither one changes the exit code.'
				}
			]
		},
		{
			kind: 'code',
			id: 'first-run/raise-level',
			title: 'Make a rule an error',
			body: `The team's word list has to hold before a page ships. Make \`House.Terms\` report as an \`error\`, without editing the rule's file.`,
			styles,
			config,
			text,
			edit: 'config',
			solution: `${config}
House.Terms = error
`,
			expect: all.map((a) =>
				a.check === 'House.Terms' ? { ...a, severity: 'error' as const } : a
			),
			hint: 'The key that switches a rule off also takes a level: `suggestion`, `warning`, or `error`.'
		},
		{
			kind: 'code',
			id: 'first-run/min-alert-level',
			title: 'Report less',
			body: `Suggestions are useful in an editor and noise in a build log. Change the configuration to report warnings and errors only.`,
			styles,
			config,
			text,
			edit: 'config',
			solution: config.replace('MinAlertLevel = suggestion', 'MinAlertLevel = warning'),
			expect: all.filter((a) => a.check !== 'House.Wordiness'),
			hint: '`MinAlertLevel` is the lowest severity Vale reports. It is set above the first section.'
		},
		{
			kind: 'choice',
			id: 'first-run/sections',
			title: 'A file in two sections',
			body: `A section header is a glob, and a file takes the keys of every section it matches, in the order they are written:

\`\`\`ini
StylesPath = styles

[*]
BasedOnStyles = Vale

[*.md]
BasedOnStyles = House
\`\`\`

Which styles run on \`README.md\`?`,
			options: [
				{
					text: '`Vale` and `House`.',
					feedback:
						"The file matches both sections, and the lists don't add up. A later matching section replaces `BasedOnStyles`."
				},
				{
					text: '`House` only.',
					correct: true,
					feedback:
						'Right. A later matching section replaces the list. To run both on Markdown, the second section says `BasedOnStyles = Vale, House`.'
				},
				{
					text: '`Vale` only. The first matching section wins.',
					feedback:
						'Sections are read in order and each one that matches applies. For `BasedOnStyles`, the last one that sets it is the one that holds.'
				}
			]
		},
		{
			kind: 'code',
			id: 'first-run/fix-the-text',
			title: 'Fix the page',
			body: `The configuration is settled. Now do what a writer does with it: edit the page until Vale reports nothing.

Each alert is marked in the text, and its message says what the rule wants.`,
			styles,
			config,
			text,
			edit: 'text',
			solution: `# Getting started

To install the plugin, you need a recent browser.

The plugin has a website and an email list. You
will receive a warning the first time it runs.

To use a custom theme, pass its name when you start the plugin.
`,
			expect: [],
			keep: ['install the plugin', 'custom theme'],
			hint: 'Work down the list of alerts. A `substitution` rule names its replacement in the message, and the spelling rule marks the word to correct.'
		}
	]
};
