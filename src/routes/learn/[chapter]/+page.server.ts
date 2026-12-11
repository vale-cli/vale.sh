import { error } from '@sveltejs/kit';
import { engineStaged } from '$lib/server/engine';
import { mdToHtml } from '$lib/md';
import { chapter, chapters } from '$lib/learn';
import type { EntryGenerator, PageServerLoad } from './$types';

export const prerender = engineStaged;

// The site prerenders, so every chapter is named up front.
export const entries: EntryGenerator = () => chapters.map((c) => ({ chapter: c.id }));

export const load: PageServerLoad = ({ params }) => {
	const found = engineStaged ? chapter(params.chapter) : undefined;
	if (!found) error(404, 'Not found');

	const at = chapters.indexOf(found);
	const next = chapters[at + 1];
	return {
		number: at + 1,
		chapter: {
			id: found.id,
			title: found.title,
			summary: found.summary,
			docs: found.docs
		},
		// The course is written in Markdown; the page shows its HTML.
		exercises: found.exercises.map((ex) => ({
			ex,
			body: mdToHtml(ex.body),
			hint: ex.kind === 'code' ? mdToHtml(ex.hint) : '',
			options:
				ex.kind === 'choice'
					? ex.options.map((o) => ({
							text: mdToHtml(o.text),
							feedback: mdToHtml(o.feedback),
							correct: o.correct
						}))
					: []
		})),
		next: next ? { id: next.id, title: next.title } : null
	};
};
