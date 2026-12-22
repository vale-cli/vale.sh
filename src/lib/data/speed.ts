/*
	The headline corpus is GitLab's documentation, linted with the .vale.ini
	GitLab checks into its own repository. Nothing here is a configuration we
	invented to look good: it is one company's real docs, real styles, and real
	rule set. The methodology note at the bottom pins the commit.
*/
/*
	Four real documentation sets, each linted with the configuration its own
	project ships. Rule counts differ more than corpus sizes do, which is why
	the picker shows both.
*/
export const projects = [
	{
		id: 'docker',
		name: 'Docker',
		avatar: '/users/avatars/docker.png',
		format: 'Markdown',
		formatIcon: 'markdown',
		docs: 'https://github.com/docker/docs/tree/main/content',
		config: 'https://github.com/docker/docs/blob/main/.vale.ini',
		commit: '86dd043',
		clone: 'https://github.com/docker/docs.git',
		dir: 'docs',
		target: 'content/',
		pages: 1056,
		mb: 7.66,
		rules: 14,
		seconds: 4.84,
		note: 'Fourteen rules they wrote themselves, with per-directory overrides that relax them for generated reference content and release notes.',
		levels: { suggestion: 86, warning: 300, error: 361 }
	},
	{
		id: 'gitlab',
		name: 'GitLab',
		avatar: '/users/avatars/gitlab.png',
		format: 'Markdown',
		formatIcon: 'markdown',
		docs: 'https://gitlab.com/gitlab-org/gitlab/-/tree/master/doc',
		config: 'https://gitlab.com/gitlab-org/gitlab/-/blob/master/.vale.ini',
		commit: '57f859d1',
		clone: 'https://gitlab.com/gitlab-org/gitlab.git',
		dir: 'gitlab',
		target: 'doc/',
		glob: '!*graphql/reference*',
		pages: 2826,
		mb: 31.3,
		rules: 82,
		seconds: 6.02,
		note: 'The largest corpus here and the most rules. Excludes one 4.5 MB generated GraphQL reference; including it the run takes about as long.',
		levels: { suggestion: 15214, warning: 9788, error: 18 }
	},
	{
		id: 'ti',
		name: 'Texas Instruments',
		avatar: '/users/avatars/TexasInstruments.png',
		format: 'reStructuredText',
		formatIcon: 'sphinx',
		docs: 'https://github.com/TexasInstruments/processor-sdk-doc',
		config: 'https://github.com/TexasInstruments/processor-sdk-doc/blob/master/.vale.ini',
		commit: 'ccab88e',
		clone: 'https://github.com/TexasInstruments/processor-sdk-doc.git',
		dir: 'processor-sdk-doc',
		target: '.',
		pages: 632,
		mb: 5.61,
		rules: 38,
		seconds: 1.81,
		note: 'Every embedded-systems manual in the SDK, checked against the Red Hat style and their own vocabulary. Vale reads reStructuredText itself, so no Python runs alongside it.',
		levels: { suggestion: 28730, warning: 12448, error: 1020 }
	},
	{
		id: 'circleci',
		name: 'CircleCI',
		avatar: '/users/avatars/circleci.png',
		format: 'AsciiDoc',
		formatIcon: 'asciidoctor',
		docs: 'https://github.com/circleci/circleci-docs',
		config: 'https://github.com/circleci/circleci-docs/blob/main/.vale.ini',
		commit: '6ae1fec',
		clone: 'https://github.com/circleci/circleci-docs.git',
		dir: 'circleci-docs',
		target: '.',
		pages: 812,
		mb: 6.15,
		rules: 62,
		seconds: 5.96,
		note: 'Eight hundred AsciiDoc pages against 62 rules, in about six seconds. Vale reads AsciiDoc itself, so no Ruby runs alongside it.',
		levels: { suggestion: 8811, warning: 6208, error: 3359 }
	}
];
