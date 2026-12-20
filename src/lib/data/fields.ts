import FileCode from 'lucide-svelte/icons/file-code';
import Feather from 'lucide-svelte/icons/feather';
import FlaskConical from 'lucide-svelte/icons/flask-conical';
import GitCommitHorizontal from 'lucide-svelte/icons/git-commit-horizontal';
import Bot from 'lucide-svelte/icons/bot';
import Landmark from 'lucide-svelte/icons/landmark';
import AppWindow from 'lucide-svelte/icons/app-window';
import GitFork from 'lucide-svelte/icons/git-fork';

/**
 * The kinds of writing Vale is set up for: one card each on the home page,
 * and one guide each under /for/[id].
 *
 * Adding a field is adding an entry here. Every package, adopter, and post
 * named below exists in this repo (packages.json, adopters.json,
 * src/posts), and the build fails on one that doesn't, so a rename shows up
 * instead of a dead card.
 *
 * Checked against Vale 3.27.0: each guide's config syncs and loads, and
 * Research's prints only the W101 note its config explains.
 */

export type Link = { label: string; href: string; note?: string };

/** A package published outside the Explorer, installed by its URL. */
export type ExternalPackage = { name: string; description: string; href: string };

export type Field = {
	id: string;
	/** The card's label. */
	label: string;
	icon: typeof FileCode;
	/** The guide page's title and its one-line summary. */
	title: string;
	summary: string;
	/** The opening paragraph of the guide. */
	lede: string;

	/** Packages from the Explorer by name, or published elsewhere, most useful first. */
	packages: (string | ExternalPackage)[];
	/** A starting configuration, and what it does in one sentence. */
	config: { code: string; note: string };
	/** Where the prose lives, each with its page in the manual. */
	formats: Link[];
	/** Posts on this blog, by slug. */
	posts: string[];
	/** Teams in adopters.json who write this kind of text, by name. */
	adopters: string[];
	/** What those teams lint, said plainly: the lede of "Who runs it". */
	adoptersNote: string;
	/** Editors, CI, and platforms from $lib/data/integrations, by name. */
	integrations: string[];
	/** Why these, for this kind of writing: the lede of "Where it runs". */
	integrationsNote: string;
	/** Agent skills from $lib/data/skills, by name, in the order to reach for them. */
	skills: string[];
	/** Further reading in the manual. */
	docs: Link[];
};

const docs = (path: string) => `https://docs.vale.sh/${path}`;

export const fields: Field[] = [
	{
		id: 'technical',
		label: 'Technical',
		icon: FileCode,
		title: 'Vale for technical writing',
		summary: 'Docs, references, and the style guide your team already follows.',
		lede: 'Vale started with technical writing. Its first job was turning a style guide that lives in a wiki into rules that run on every pull request. Start from a published guide like Microsoft’s, Google’s, or Red Hat’s, add the terms your product owns, and Vale reads Markdown, AsciiDoc, DITA, reStructuredText, and MDX through real parsers, so code blocks and URLs are never flagged.',
		packages: [
			'Microsoft',
			'Google',
			'RedHat',
			'Elastic',
			'Salesforce',
			'Diataxis',
			'GlobalEnglish',
			'APIDocs',
			'A11y',
			'TechTerms',
			'Std'
		],
		config: {
			note: 'A published style for the voice, plus Diátaxis to check that each page does the job its folder claims.',
			code: `StylesPath = styles
MinAlertLevel = suggestion
Packages = Microsoft, Diataxis

[docs/**/*.md]
BasedOnStyles = Vale, Microsoft

[docs/tutorials/*.md]
BasedOnStyles = Vale, Microsoft, Tutorial

[docs/how-to/*.md]
BasedOnStyles = Vale, Microsoft, HowTo`
		},
		formats: [
			{ label: 'Markdown', href: docs('formats/markdown') },
			{ label: 'AsciiDoc', href: docs('formats/asciidoc') },
			{ label: 'DITA', href: docs('formats/dita') },
			{ label: 'reStructuredText', href: docs('formats/restructuredtext') },
			{ label: 'Sphinx', href: docs('formats/sphinx') },
			{ label: 'MDX', href: docs('formats/mdx') },
			{ label: 'Markdoc', href: docs('formats/markdoc') },
			{ label: 'HTML', href: docs('formats/html') },
			{ label: 'XML', href: docs('formats/xml') }
		],
		posts: [
			'diataxis',
			'case-study-gov-uk',
			'case-study-pnpm',
			'case-study-epic-lore',
			'spelling',
			'testing-rules',
			'std'
		],
		adopters: [
			'GitLab',
			'Kong',
			'Red Hat',
			'Elastic',
			'Grafana Labs',
			'Datadog',
			'Microsoft',
			'Epic Games',
			'MetaMask',
			'Polkadot'
		],
		adoptersNote:
			'Documentation teams who run Vale on every change, from developer platforms and observability tools to blockchain protocols. Several publish their style as a package anyone can install.',
		integrations: [
			'VS Code',
			'JetBrains',
			'Oxygen XML',
			'GitHub Actions',
			'pre-commit',
			'Mintlify',
			'Promptless'
		],
		integrationsNote:
			'In the editor while the page is written, as a check on every pull request, and inside the docs platforms that run Vale themselves. Oxygen XML covers DITA.',
		skills: ['onboard', 'from-guide', 'triage', 'write-guide'],
		docs: [
			{ label: 'Quickstart', href: docs('topics/quickstart') },
			{ label: 'Styles', href: docs('topics/styles'), note: 'Writing your own rules' },
			{ label: 'Testing rules', href: docs('topics/testing') },
			{
				label: 'Scopes',
				href: docs('topics/scopes'),
				note: 'Targeting headings, lists, and tables'
			}
		]
	},
	{
		id: 'public',
		label: 'Public sector',
		icon: Landmark,
		title: 'Vale for the public sector',
		summary: 'Plain English for the public, held to a government style guide.',
		lede: 'Writing for the public has rules that a product team’s docs don’t. The text has to use plain English anyone can follow and work with a screen reader. It also defines acronyms the first time and avoids the words on a government style guide’s list. GOV.UK publishes its technical style guide as a Vale package any team can install, and the Readability, A11y, and alex packages check reading level, accessibility, and inclusive language on top.',
		packages: [
			{
				name: 'GOV.UK',
				description:
					'The GOV.UK Technical Style guide as Vale rules. It lists words to avoid and words to avoid unless a condition holds, and checks that acronyms are defined on first use and for common misspellings. Published by the Government Digital Service.',
				href: 'https://github.com/alphagov/tech-docs-linter'
			},
			'PlainLanguage',
			'Readability',
			'A11y',
			'alex',
			'neighbor',
			'write-good'
		],
		config: {
			note: 'The GOV.UK style installs by its release URL. Readability scores the reading level, A11y checks alt text, link text, and headings, and alex flags insensitive language. On a short page the readability scores fire as suggestions; raise MinAlertLevel to warning to see only the rest.',
			code: `StylesPath = styles
MinAlertLevel = suggestion
Packages = https://github.com/alphagov/tech-docs-linter/releases/latest/download/tech-writing-style-guide.zip, \\
  Readability, A11y, alex

[content/*.md]
BasedOnStyles = Vale, tech-writing-style-guide, Readability, A11y, alex`
		},
		formats: [
			{ label: 'Markdown', href: docs('formats/markdown') },
			{ label: 'HTML', href: docs('formats/html') },
			{ label: 'AsciiDoc', href: docs('formats/asciidoc') },
			{ label: 'Quarto', href: docs('formats/quarto'), note: 'Decision records and reports' },
			{ label: 'reStructuredText', href: docs('formats/restructuredtext') },
			{
				label: 'Source code',
				href: docs('formats/code'),
				note: 'Comments, as GOV.UK One Login checks'
			}
		],
		posts: ['case-study-gov-uk'],
		adopters: [
			'GOV.UK',
			'GOV.UK One Login',
			'Defra',
			'DigitalService',
			'Government of Western Australia',
			'NASA',
			'Platform One',
			'ICTU',
			'OASIS Open',
			'HURIDOCS'
		],
		adoptersNote:
			'Governments, agencies, and public-interest groups running Vale on what they publish, such as service guidance, architecture decisions, specifications, and the docs for public platforms.',
		integrations: ['Browser', 'VS Code', 'GitHub Actions', 'pre-commit', 'Mintlify'],
		integrationsNote:
			'Content designers often write in a browser instead of a code editor. The extension checks text where it’s typed. The same rules then run in CI before anything is published.',
		skills: ['onboard', 'from-guide', 'tune', 'vocab'],
		docs: [
			{ label: 'Readability', href: docs('checks/readability'), note: 'Reading-level checks' },
			{
				label: 'Substitution',
				href: docs('checks/substitution'),
				note: 'Turning a words-to-avoid list into a rule'
			},
			{ label: 'Packages', href: docs('keys/packages'), note: 'Installing a style by its URL' },
			{ label: 'Vocabularies', href: docs('keys/vocabularies') }
		]
	},
	{
		id: 'research',
		label: 'Research',
		icon: FlaskConical,
		title: 'Vale for research',
		summary: 'Papers, notebooks, and the docs for the software research runs on.',
		lede: 'Research produces two kinds of writing, the paper and the docs for the code behind it, often in the same repository. For the paper, the Journals package turns the conventions every journal shares, the Nature and PLOS ONE guidelines, and the CONSORT, STROBE, and PRISMA checklists into rules read section by section, in Jupyter notebooks, Quarto, R Markdown, Typst, and MyST. For the docs, research groups from rOpenSci to Rubin Observatory already run Vale with a published style or one of their own.',
		packages: ['Journals', 'Google', 'Readability', 'proselint', 'write-good', 'TechTerms'],
		config: {
			note: 'The paper gets the shared conventions, the IMRaD structure, one journal’s guidelines, and the checklist for the study design; the docs get Google’s style, the most common choice among the research groups below. Vale prints a note that the docs section replaces the styles Journals turns on for every Markdown file. That’s intended, since a README has no Methods section.',
			code: `StylesPath = styles
MinAlertLevel = suggestion
Packages = Journals, Google
Vocab = Journals

[paper/*.{md,qmd,ipynb}]
BasedOnStyles = Journals, IMRaD, PLOS, CONSORT
IMRaD.AbstractLength[max] = 300

[docs/**/*.md]
BasedOnStyles = Vale, Google`
		},
		formats: [
			{
				label: 'Jupyter',
				href: docs('formats/jupyter'),
				note: 'Markdown cells, and comments in code cells'
			},
			{ label: 'Quarto', href: docs('formats/quarto') },
			{ label: 'R Markdown', href: docs('formats/rmarkdown') },
			{ label: 'Typst', href: docs('formats/typst') },
			{ label: 'MyST', href: docs('formats/myst') },
			{ label: 'reStructuredText', href: docs('formats/restructuredtext'), note: 'And Sphinx' },
			{ label: 'Org', href: docs('formats/org') }
		],
		posts: ['journals', 'case-study-rubin-observatory', 'spelling'],
		adoptersNote:
			'Research groups and institutes running Vale on the docs for the software their research depends on. The Journals package is new, so none of them lint papers with it yet.',
		adopters: [
			'Rubin Observatory',
			'rOpenSci',
			'pyOpenSci',
			'nf-core',
			'JuMP',
			'Qiskit',
			'Mesa',
			'NEST Simulator',
			'OpenSAFELY',
			'Lean'
		],
		integrations: ['VS Code', 'JetBrains', 'Emacs', 'Neovim', 'GitHub Actions', 'pre-commit'],
		integrationsNote:
			'Research is written in VS Code and PyCharm (for notebooks and Quarto) and in Emacs (for Org). The same config runs in CI on the docs and the paper.',
		skills: ['onboard', 'vocab', 'ignore', 'ci'],
		docs: [
			{ label: 'Jupyter notebooks', href: docs('formats/jupyter') },
			{ label: 'Vocabularies', href: docs('keys/vocabularies'), note: 'Terms your field accepts' },
			{ label: 'Spelling', href: docs('checks/spelling') },
			{ label: 'Scopes', href: docs('topics/scopes'), note: 'Rules for one section' }
		]
	},
	{
		id: 'creative',
		label: 'Creative',
		icon: Feather,
		title: 'Vale for creative writing',
		summary: 'Fiction, essays, and the rules writers have argued over for a century.',
		lede: 'The craft advice in a writing book is a list of things to watch for, which is what a linter does. The Fiction package has rules for filter words, told emotions, stock phrases, and dialogue punctuation, with Elmore Leonard’s rules, Chuck Palahniuk’s, and Strunk’s 1918 Elements of Style beside them. Most rules are suggestions. They point things out the way a second reader would, and they don’t block anything.',
		packages: ['Fiction', 'Voices', 'Readability', 'proselint', 'write-good'],
		config: {
			note: 'The Fiction package with Leonard’s rules on the manuscript. Readability scores stay suggestions, so they inform a revision rather than block one.',
			code: `StylesPath = styles
MinAlertLevel = suggestion
Packages = Fiction, Readability

[manuscript/*.md]
BasedOnStyles = Vale, Fiction, Leonard, Readability`
		},
		formats: [
			{ label: 'Markdown', href: docs('formats/markdown') },
			{ label: 'Org', href: docs('formats/org') },
			{ label: 'Plain text', href: docs('formats/text') },
			{ label: 'HTML', href: docs('formats/html') },
			{ label: 'Typst', href: docs('formats/typst') }
		],
		posts: ['voices', 'std'],
		adopters: [
			'Thinking in Python',
			'LinuxBoot',
			'Open Liberty',
			'Rackspace',
			'InnerSource Commons',
			'PostHog',
			'TrussWorks',
			'Matter',
			'Stakater',
			'Engineering Handbook'
		],
		adoptersNote:
			'Teams who lint long-form writing, such as book manuscripts, blogs, and open handbooks. None in the directory lint fiction yet; the Fiction package is new.',
		integrations: ['Obsidian', 'Browser', 'VS Code', 'Emacs', 'Zed', 'Sublime Text'],
		integrationsNote:
			'Writers draft in notes apps and plain editors more than in IDEs. Each of these shows alerts as you type, from the same config the manuscript uses.',
		skills: ['setup', 'tune', 'rule', 'vocab'],
		docs: [
			{ label: 'Styles', href: docs('topics/styles'), note: 'Turning your own rules into checks' },
			{ label: 'Vocabularies', href: docs('keys/vocabularies'), note: 'Names and invented words' },
			{ label: 'Spelling', href: docs('checks/spelling') }
		]
	},
	{
		id: 'product',
		label: 'Product & UX',
		icon: AppWindow,
		title: 'Vale for product and UX writing',
		summary: 'Buttons, error messages, and the strings in your locale files.',
		lede: 'The words in an interface are written once and read on every screen, in button labels, error messages, and empty states. They live in locale files no docs linter opens. The Microcopy package reads them there, through a View that tells a label from a message by its key, and checks the conventions design systems share, such as sentence-case labels, a specific verb on every button, errors that say what to do next, and no “please” or “click here”. GlobalEnglish keeps the same strings ready for translation.',
		packages: ['Microcopy', 'GlobalEnglish', 'A11y', 'alex', 'TechTerms'],
		config: {
			note: 'Microcopy reads the locale file through its I18n View. The label rules apply to button and title keys, and the other rules apply to every message. The docs get Microcopy’s message rules and GlobalEnglish beside them.',
			code: `StylesPath = styles
MinAlertLevel = suggestion
Packages = Microcopy, GlobalEnglish

[locales/*.{json,yml}]
BasedOnStyles = Vale, Microcopy
View = I18n

[docs/*.md]
BasedOnStyles = Vale, Microcopy, GlobalEnglish`
		},
		formats: [
			{ label: 'I18n JSON', href: '/explorer/assets/I18nJSON', note: 'Locale files, by View' },
			{ label: 'I18n YAML', href: '/explorer/assets/I18nYAML' },
			{ label: 'Android strings', href: '/explorer/assets/AndroidStrings' },
			{ label: 'Apple strings', href: '/explorer/assets/AppleStrings' },
			{ label: 'Markdown', href: docs('formats/markdown') },
			{ label: 'MDX', href: docs('formats/mdx'), note: 'Component docs' }
		],
		posts: ['spelling'],
		adopters: ['SuperTokens', 'Zeabur', 'NASA', 'Cypress', 'Semrush', 'Marigold', 'MUI', 'Netwrix'],
		adoptersNote:
			'Teams who lint the text of a product, such as error strings in TSX, interface strings in two languages, and the UI components in a design system, along with the docs beside them.',
		integrations: ['Browser', 'VS Code', 'GitHub Actions', 'pre-commit', 'Language server'],
		integrationsNote:
			'The browser extension checks a string where it’s typed, in a pull request or a design tool’s comment box. In the repository, the same config runs on the locale files in the editor and in CI.',
		skills: ['setup', 'vocab', 'tune', 'ci'],
		docs: [
			{ label: 'Views', href: docs('topics/views'), note: 'Reading locale files' },
			{ label: 'Vocabularies', href: docs('keys/vocabularies'), note: 'Product and feature names' },
			{ label: 'Scopes', href: docs('topics/scopes') }
		]
	},
	{
		id: 'code',
		label: 'Code & data',
		icon: GitCommitHorizontal,
		title: 'Vale for code and data',
		summary: 'Comments, API descriptions, the log, and other prose in files that aren’t prose.',
		lede: 'A repository has prose all through it that no docs linter reads, such as doc comments, the descriptions in an OpenAPI spec, and commit messages. Vale finds it. Tree-sitter grammars lift comments out of source code, a View pulls named fields out of JSON and YAML, and a TextFSM template splits a commit message into its subject and body. A rule then checks a commit subject the same way it checks a heading.',
		packages: ['Commits', 'Comments', 'APIDocs', 'Changelog', 'TechTerms', 'Std'],
		config: {
			note: 'Commit messages against Conventional Commits, and doc comments against their language’s conventions. Grammars has vale sync fetch the parsers that find the comments. For the descriptions in an OpenAPI spec, add the View from the Views docs.',
			code: `StylesPath = styles
Packages = Commits, Comments
Grammars = go, java, kotlin

[COMMIT_EDITMSG]
BasedOnStyles = Commits, Conventional

[*.{go,java,kt}]
BasedOnStyles = Vale, Comments`
		},
		formats: [
			{ label: 'Source code', href: docs('formats/code'), note: 'Comments in 27 languages' },
			{ label: 'Views', href: docs('topics/views'), note: 'JSON, YAML, TOML, and plain text' },
			{ label: 'Commit messages', href: docs('guides/commit-messages') },
			{ label: 'TextFSM', href: docs('guides/textfsm') },
			{ label: 'Front matter', href: docs('formats/front-matter') }
		],
		posts: ['commits', 'openapi', 'case-study-pnpm', 'spelling'],
		adopters: [
			'pnpm',
			'Renovate',
			'Gravitee',
			'pgEdge',
			'Veecle',
			'TestNG',
			'Workflow Orchestrator',
			'DigitalService',
			'Open Podcast API',
			'Marigold'
		],
		adoptersNote:
			'Teams who lint the prose outside their docs, such as comments in Rust, Go, TypeScript, and Java, Python docstrings, API specs, and changesets.',
		integrations: [
			'pre-commit',
			'GitHub Actions',
			'Language server',
			'VS Code',
			'JetBrains',
			'Neovim',
			'Qt Creator'
		],
		integrationsNote:
			'A commit-msg or pre-commit hook checks the message and the comments before they are committed, and CI checks them again. The language server flags them in any editor that speaks LSP. Qt Creator covers QDoc comments.',
		skills: ['commits', 'ci', 'setup', 'ignore'],
		docs: [
			{
				label: 'Commits',
				href: docs('guides/commit-messages'),
				note: 'Install, conventions, and the hook'
			},
			{ label: 'Views', href: docs('topics/views') },
			{ label: 'Code', href: docs('formats/code') },
			{ label: 'TextFSM', href: docs('guides/textfsm') }
		]
	},
	{
		id: 'opensource',
		label: 'Open source',
		icon: GitFork,
		title: 'Vale for open source',
		summary: 'The README, the contributing guide, and the log a project keeps.',
		lede: 'An open-source project is read first through a few files. A README says what the project is and how to install it, and a contributing guide tells a newcomer where to start. The changelog and the commit log are read too, and each of these files has a published convention. The OpenSource package checks the README against Standard Readme and the contributing guide against The Good Docs Project and GitHub’s Open Source Guides, with a welcoming-language style on both; Changelog and Commits cover the rest.',
		packages: ['OpenSource', 'Commits', 'Changelog', 'Std', 'alex', 'Readability'],
		config: {
			note: 'Each file gets the style written for it, chosen by its name, and the README and the contributing guide share the welcoming-language rules. Add a [COMMIT_EDITMSG] section with Commits to check the log in a commit-msg hook.',
			code: `StylesPath = styles
MinAlertLevel = suggestion
Packages = OpenSource, Commits, Changelog

[**/README.md]
BasedOnStyles = Vale, Readme, Welcoming

[**/CONTRIBUTING.md]
BasedOnStyles = Vale, Contributing, Welcoming

[CHANGELOG.md]
BasedOnStyles = Changelog`
		},
		formats: [
			{ label: 'Markdown', href: docs('formats/markdown'), note: 'README and CONTRIBUTING' },
			{ label: 'Commit messages', href: docs('guides/commit-messages') },
			{ label: 'reStructuredText', href: docs('formats/restructuredtext'), note: 'And Sphinx' },
			{ label: 'AsciiDoc', href: docs('formats/asciidoc') }
		],
		posts: ['case-study-pnpm', 'commits', 'std'],
		adopters: [
			'Fedora Linux',
			'Qt',
			'InnerSource Commons',
			'Write the Docs',
			'pyOpenSci',
			'Matter',
			'Stakater',
			'Engineering Handbook',
			'Open Energy Transition',
			'PostHog'
		],
		adoptersNote:
			'Projects and communities that run Vale on what newcomers read, such as contributor docs and toolchains, handbooks, and the style packages several of them publish for anyone to install.',
		integrations: ['GitHub Actions', 'pre-commit', 'VS Code', 'Language server', 'Browser'],
		integrationsNote:
			'A pull request is where a contributor meets the project’s style, so CI is the gate and pre-commit catches it earlier. The browser extension checks an issue or a pull request description as it’s written.',
		skills: ['onboard', 'setup', 'commits', 'vocab'],
		docs: [
			{ label: 'Packages', href: docs('keys/packages') },
			{ label: 'Globbing', href: docs('guides/globbing'), note: 'Sections by file name' },
			{ label: 'Commits', href: docs('guides/commit-messages') },
			{ label: 'Vocabularies', href: docs('keys/vocabularies'), note: 'Your project’s names' }
		]
	},
	{
		id: 'agents',
		label: 'AI & agents',
		icon: Bot,
		title: 'Vale for AI and agents',
		summary: 'Hold what a model writes, and what you write for one, to a standard.',
		lede: 'A writing skill in a prompt is a list of constraints the model is asked to remember. As Vale rules, they are checked on every draft instead. Voices covers hedging, puffery, and throat clearing, with voices like Direct and Simple on top; AiTells flags the patterns of AI-written prose; and Prompts lints the instruction files themselves (AGENTS.md, CLAUDE.md, and SKILL.md).',
		packages: ['Voices', 'AiTells', 'Prompts', 'Readability'],
		config: {
			note: 'A voice for what the model writes, and the Prompts rules for the files that instruct it.',
			code: `StylesPath = styles
Packages = Voices, Prompts

[*.md]
BasedOnStyles = Voices, Direct

[{AGENTS,CLAUDE,SKILL}.md]
BasedOnStyles = Prompts`
		},
		formats: [
			{ label: 'Markdown', href: docs('formats/markdown') },
			{ label: 'Views', href: docs('topics/views'), note: 'Transcripts, one speaker at a time' },
			{ label: 'MCP', href: docs('guides/mcp') },
			{ label: 'AI review', href: docs('guides/ai-review') },
			{ label: 'LSP', href: docs('guides/lsp') }
		],
		posts: ['voices', 'onboard', 'quality-gate'],
		adopters: [
			'NVIDIA',
			'CircleCI',
			'Promptless',
			'Mastra',
			'Uniswap',
			'seedcord',
			'Modelplane',
			'gqlgen',
			'Broad Institute',
			'pgEdge'
		],
		adoptersNote:
			'Teams who use Vale on what models write, or on the docs for the agents they build. Some run it as a check in an agent or as a skill the agent follows, and some use a style that flags AI tells.',
		integrations: ['Promptless', 'Language server', 'VS Code', 'GitHub Actions', 'pre-commit'],
		integrationsNote:
			'Promptless runs Vale on every draft its agent makes. The language server reports to any LSP client, and the VS Code extension also works in Cursor and Windsurf. In CI, the same rules check what an agent opens.',
		skills: ['onboard', 'rule', 'fix', 'doctor'],
		docs: [
			{ label: 'Agents', href: docs('guides/agents') },
			{ label: 'Setting up with an agent', href: docs('guides/agent-setup') },
			{ label: 'MCP', href: docs('guides/mcp') },
			{ label: 'Agent skills', href: '/skills' }
		]
	}
];

export function field(id: string): Field | undefined {
	return fields.find((f) => f.id === id);
}
