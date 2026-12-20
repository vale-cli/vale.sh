import Code from 'lucide-svelte/icons/code';
import FileCode from 'lucide-svelte/icons/file-code-2';
import Layers from 'lucide-svelte/icons/layers';
import Gauge from 'lucide-svelte/icons/gauge';
import Braces from 'lucide-svelte/icons/braces';

/**
 * The deep-dive pages under /features.
 *
 * Shared so the landing cards, the in-page "keep reading" rail, and the
 * metadata on each page all read from one list — a new feature only has to
 * be added here and given a route.
 */
export const features = [
	{
		slug: 'markup',
		icon: Code,
		title: 'Scopes',
		tagline: 'Parses your markup instead of guessing at it',
		description:
			'Twelve formats, each parsed by its own parser. Rules can target headings, lists, or table cells. Vale skips code spans, URLs, and fenced blocks before any rule runs.'
	},
	{
		slug: 'code',
		icon: FileCode,
		title: 'Code',
		tagline: 'Your comments are documentation too',
		description:
			'Vale extracts comments from nineteen languages with tree-sitter grammars. It finds where each comment ends, and a marker inside a string literal is treated as code. The Markdown inside a doc comment is linted as though it were its own file.'
	},
	{
		slug: 'views',
		icon: Layers,
		title: 'Views',
		tagline: 'Prose inside files that aren’t prose',
		description:
			'An OpenAPI description, a notebook cell, the body of a commit, a docstring: a View marks where the prose is in a file that isn’t a document. Vale lints that prose and skips the rest. A rule can target any one part by name.'
	},
	{
		slug: 'scripts',
		icon: Braces,
		title: 'Scripts',
		tagline: 'Write a rule as a program',
		description:
			'A script rule is a Tengo program run on each block, with the page as Vale parsed it: its sections, links, sentences, and the part of speech of each word. One rule works for all formats.'
	},
	{
		slug: 'speed',
		icon: Gauge,
		title: 'Speed',
		tagline: 'One binary, nothing to install alongside it',
		description:
			'Written in Go, with no runtime and files linted in parallel. GitLab runs 82 rules across all 2,826 pages of its documentation in about six seconds.'
	}
] as const;

export type Feature = (typeof features)[number];

export function otherFeatures(slug: string): readonly Feature[] {
	return features.filter((f) => f.slug !== slug);
}
