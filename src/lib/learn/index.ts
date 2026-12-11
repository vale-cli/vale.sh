import type { Chapter, Exercise } from './course';
import { firstRun } from './chapters/first-run';

/** The chapters that are written, in order. */
export const chapters: Chapter[] = [firstRun];

/** A chapter that is planned: what it covers, and the docs it draws on. */
export type Planned = { title: string; summary: string; topics: string[] };

export const planned: Planned[] = [
	{
		title: 'Writing rules',
		summary: 'The parts of a rule, and the checks most styles are built from.',
		topics: [
			'existence',
			'substitution',
			'occurrence',
			'repetition',
			'consistency',
			'conditional',
			'capitalization'
		]
	},
	{
		title: 'Scopes',
		summary: 'Pointing a rule at headings, lists, links, sentences, or one section of a page.',
		topics: ['Scope parts', 'Inline elements', 'Negation and chains', 'Selections', 'Named scopes']
	},
	{
		title: 'Markup',
		summary: 'Rules about the page as it is written: its markers, layout, links, and code blocks.',
		topics: ['Blocks as written', 'Layout counts', 'Link forms', "A page's data", 'Front matter']
	},
	{
		title: 'Vocabulary and spelling',
		summary: 'Teaching Vale a project’s words, and the words it rejects.',
		topics: ['Vocabularies', 'Vale.Terms and Vale.Avoid', 'spelling', 'Ignoring text']
	},
	{
		title: 'Fixes',
		summary: 'Giving a rule the edit that resolves it, for an editor or an agent to apply.',
		topics: ['replace', 'remove', 'edit', 'suggest', 'convert']
	},
	{
		title: 'Measuring prose',
		summary: 'Counts, formulas, readability scores, and patterns over parts of speech.',
		topics: ['metric', 'readability', 'sequence']
	},
	{
		title: 'Styles at scale',
		summary: 'Sharing, extending, and testing a style across projects.',
		topics: ['Extending a rule', 'Parameters', 'Packages', 'vale test']
	},
	{
		title: 'Scripts',
		summary: 'Rules written as programs, for what a pattern can’t express.',
		topics: ['script', 'The page as written', 'Modules']
	},
	{
		title: 'AI and agents',
		summary: 'Holding model output to a voice, and running Vale beside an AI reviewer.',
		topics: ['A voice of your own', 'AI review', 'Hooks and skills', 'MCP']
	}
];

export const chapter = (id: string) => chapters.find((c) => c.id === id);

export const exercises = (): Exercise[] => chapters.flatMap((c) => c.exercises);
