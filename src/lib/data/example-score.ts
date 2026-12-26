/**
 * How much of a team's setup a newcomer can open and copy, as points for the
 * practices its public files show. Popularity only breaks ties.
 */
export const EXAMPLE_POINTS: Record<string, number> = {
	studied: 4,
	house: 3,
	ci: 3,
	active: 2,
	agents: 2,
	vocab: 1,
	precommit: 1,
	contributing: 1,
	task: 1,
	vscode: 1
};

// One pipeline is enough: a second CI system doesn't score again.
const CI = ['action', 'gitlabci', 'circleci', 'buildkite'];

export type Example = {
	name: string;
	/** The facet ids from `usageOf`. */
	practices: Set<string>;
	/** Whether a case study walks through the setup. */
	studied: boolean;
	/** Vale workflow runs in the last 30 days. */
	runs30: number | null;
	stars: number | null;
};

export function exampleScore(e: Example): number {
	const has = new Set(e.practices);
	if (e.studied) has.add('studied');
	if (CI.some((id) => has.has(id))) has.add('ci');
	if ((e.runs30 ?? 0) > 0) has.add('active');
	return Object.entries(EXAMPLE_POINTS).reduce((sum, [id, n]) => sum + (has.has(id) ? n : 0), 0);
}

/** Best example first, then most stars, then by name. */
export const byExample = (a: Example, b: Example) =>
	exampleScore(b) - exampleScore(a) ||
	(b.stars ?? 0) - (a.stars ?? 0) ||
	a.name.localeCompare(b.name);
