import { error } from '@sveltejs/kit';
import { engineStaged } from '$lib/server/engine';
import { chapters, planned } from '$lib/learn';

// The exercises run Vale, so without the engine there is no course.
export const prerender = engineStaged;

export const load = () => {
	if (!engineStaged) error(404, 'Not found');
	return {
		chapters: chapters.map((c) => ({
			id: c.id,
			title: c.title,
			summary: c.summary,
			// The exercises with something to solve; progress is counted over these.
			solve: c.exercises.filter((e) => e.kind !== 'read').map((e) => e.id)
		})),
		planned
	};
};
