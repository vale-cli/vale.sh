/**
 * Vale's audit of a style, for /tools/style-audit: the checks the MCP server's
 * `audit_style` makes, run in the browser by the same worker /tools uses.
 *
 * A style is read where it stands and nothing is linted, so the answer
 * comes as soon as the engine has loaded.
 */

export type Finding = {
	/** `Style.Rule`, or empty when the finding covers the rules in `rules`. */
	rule: string;
	rules?: string[];
	extends: string;
	kind: 'upgrade' | 'correctness' | 'performance' | 'audit';
	check?: string;
	costClass?: string;
	/** The Vale release an upgrade's fix arrived in. */
	since?: string;
	/** Where the fix is documented. */
	link?: string;
	/** The fix needs a newer Vale than the package declares. */
	raisesFloor?: boolean;
	/** What the finding's rules took over the sample, for a finding about time. */
	costMs?: number;
	reason: string;
	fix: string;
};

/** What a style cost over a sample document. */
export type Measured = {
	/** Compiling the style, before any text is read. */
	compileFloorMs: number;
	lintMs: number;
	sampleBytes: number;
	/** Rules the sample never exercised. */
	idle?: number;
	/** The time of the rules a speed fix bears on. */
	fixableMs?: number;
	/** Slowest first. */
	rules: { rule: string; lintMs: number; alerts: number }[];
};

/** Two versions of a style over one sample, the most time saved first. */
export type Compared = {
	beforeMs: number;
	afterMs: number;
	rules: {
		rule: string;
		beforeMs: number;
		afterMs: number;
		beforeAlerts: number;
		afterAlerts: number;
		sameAlerts: boolean;
		beforeLines: number;
		afterLines: number;
	}[];
};

export type Audit = {
	findings: Finding[];
	count: number;
	rulesAudited: number;
	/** The floor the style declares, and the newest release its upgrades need. */
	/** Present when the subject came with a sample. */
	measured?: Measured;
	/** Present when it came with a baseline too. */
	compared?: Compared;
	vale?: {
		declared?: string;
		upgradesNeed: string;
		withinFloor?: number;
		raiseFloor?: number;
		/** What each release offers the style, newest first. */
		byVersion?: { version: string; fixes: number; rules: number }[];
	};
};

/** What to audit: a package from the library, or files of the reader's own. */
export type Subject = {
	/** Archives to fetch, as `vale sync` would. */
	packages?: string[];
	zips?: Uint8Array[];
	files?: { path: string; text: string }[];
	/** A document to time each rule over, and the format to read it as. */
	sample?: { text: string; format: string };
	/** The style as it was, to compare with over the sample. */
	baseline?: Pick<Subject, 'packages' | 'zips' | 'files'>;
};

/** The files of a style that the audit reads; the rest stay on the reader's disk. */
export const readable = (name: string) =>
	/\.(ya?ml|tengo|tmpl|ini)$/i.test(name) ||
	/(^|\/)meta\.json$/.test(name) ||
	// A vocabulary says which unknown words the style means.
	/(^|\/)vocabularies\/[^/]+\/accept\.txt$/.test(name);

type Reply = { id: number; audit?: Audit; error?: string };

// The engine, kept between audits. Compiling it is the page's largest cost
// in memory, and a phone that pays it once per audit runs out.
let worker: Worker | null = null;
let ids = 0;
let pending: { id: number; resolve: (a: Audit) => void; reject: (e: Error) => void } | null = null;

function drop() {
	worker?.terminate();
	worker = null;
}

/** Audits a style in the page's worker. A later call replaces one still running. */
export function audit(subject: Subject): Promise<Audit> {
	// The engine runs one call at a time and can't be interrupted, so an audit
	// nobody is waiting for is ended with its worker.
	if (pending) {
		pending.reject(new Error('replaced by a later audit'));
		pending = null;
		drop();
	}
	return new Promise((resolve, reject) => {
		const id = ++ids;
		pending = { id, resolve, reject };
		if (!worker) {
			worker = new Worker('/workers/vale.js');
			worker.onmessage = (event: MessageEvent<Reply>) => {
				const job = pending;
				if (!job || event.data.id !== job.id) return;
				pending = null;
				const { audit: result, error } = event.data;
				if (result) job.resolve(result);
				else job.reject(new Error(error ?? 'no answer'));
			};
			worker.onerror = (event) => {
				const job = pending;
				pending = null;
				drop();
				job?.reject(new Error(event.message || 'the worker failed'));
			};
		}
		worker.postMessage({ id, audit: subject });
	});
}

/** Ends the engine, for a page that is done with it. */
export function release() {
	pending = null;
	drop();
}

/** The report's categories, in the order it shows them. */
export const kinds = [
	{
		id: 'upgrade',
		title: 'Upgrades',
		about:
			'What the style does by hand that Vale now does itself, and what lets it change safely: a declared Vale version and test cases.'
	},
	{
		id: 'correctness',
		title: 'Correctness',
		about: 'Rules that compile and don’t match what they mean to.'
	},
	{ id: 'performance', title: 'Performance', about: 'What the style costs to load and to run.' },
	{ id: 'audit', title: 'Unread', about: 'Rules the audit could not read.' }
] as const;

/** The findings of one check, as one line of the report. */
export type Row = { id: string; findings: Finding[]; rules: number };

export type Category = (typeof kinds)[number] & {
	rows: Row[];
	findings: number;
	/** The rules its findings name. */
	rules: number;
	/** Correctness only: the rules with a defect in what they match. */
	defects?: number;
	/** Correctness only: the share of rules with no defect, out of 100. */
	score?: number;
};

/**
 * Checks listed under correctness but not scored. A spelling note reads the
 * rule's message against an English dictionary that lacks many real words,
 * and says nothing about what the rule matches.
 */
export const unscored = new Set(['misspelled-text']);

/** The band a score falls in, at Lighthouse's thresholds. */
export const grade = (score: number) => (score >= 90 ? 'pass' : score >= 50 ? 'average' : 'fail');

const named = (findings: Finding[]) =>
	new Set(findings.flatMap((f) => (f.rule ? [f.rule] : (f.rules ?? [])))).size;

/**
 * An audit as a report: a category per kind of finding, with its findings
 * grouped by check. Only correctness is scored, since only a defect is a
 * failing: an upgrade is an offer and a cost is a measurement. Unread rules
 * are listed when there are any.
 */
export function report(result: Audit): Category[] {
	const total = result.rulesAudited;
	return kinds
		.map((kind) => {
			const findings = result.findings.filter((f) => f.kind === kind.id);
			const groups = new Map<string, Finding[]>();
			for (const f of findings) {
				const id = f.check || f.costClass || 'other';
				groups.set(id, [...(groups.get(id) ?? []), f]);
			}
			const rows = [...groups].map(([id, fs]) => ({ id, findings: fs, rules: named(fs) }));
			const rules = named(findings);
			const category = { ...kind, rows, findings: findings.length, rules };
			if (kind.id !== 'correctness') return category;
			const defects = named(findings.filter((f) => !unscored.has(f.check ?? '')));
			const clear = Math.max(0, total - defects);
			return { ...category, defects, score: total ? Math.round((100 * clear) / total) : 100 };
		})
		.filter((c) => c.id !== 'audit' || c.rows.length);
}
