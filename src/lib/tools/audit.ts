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
	/\.(ya?ml|tengo|tmpl|ini)$/i.test(name) || /(^|\/)meta\.json$/.test(name);

/** Audits a style in a worker of its own, which is ended when it answers. */
export function audit(subject: Subject): Promise<Audit> {
	return new Promise((resolve, reject) => {
		const worker = new Worker('/workers/vale.js');
		const done = (settle: () => void) => {
			worker.terminate();
			settle();
		};
		worker.onmessage = (event: MessageEvent<{ audit?: Audit; error?: string }>) => {
			const { audit: result, error } = event.data;
			done(() => (result ? resolve(result) : reject(new Error(error ?? 'no answer'))));
		};
		worker.onerror = (event) => done(() => reject(new Error(event.message || 'the worker failed')));
		worker.postMessage({ id: 1, audit: subject });
	});
}
