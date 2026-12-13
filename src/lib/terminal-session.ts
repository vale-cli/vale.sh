/**
 * The Vale sessions for the terminal demo: one document in each format, from
 * src/lib/data/terminal.json, which script/terminal.mjs writes by running
 * Vale. The helpers print alerts the way each of Vale's output formats does.
 */
import type { ValeAlert } from '$lib/tools/vale';

export type Skip = { check: string; line: number; span: [number, number]; text: string };

export type Note = {
	label: string;
	detail: string;
	skips: string[];
	/** The packaged rules this demo rule stands in for, on their Explorer pages. */
	real: { id: string; href: string }[];
};

/** A word Vale reads, and the scopes it reads it in, outermost first. */
export type Word = { line: number; span: [number, number]; scopes: string[] };

/** One output from script/terminal/outputs.json, as Vale printed it for a document. */
export type Run = {
	id: string;
	label: string;
	about?: string;
	args: string[];
	template?: string;
	stdout: string;
	exit: number;
};

/** One document from script/terminal/formats.json, and what Vale reported in it. */
export type Session = {
	id: string;
	label: string;
	path: string;
	doc: string;
	alerts: ValeAlert[];
	skips: Skip[];
	scopes: Word[];
	runs: Run[];
};

/** Every session, and what each check's alerts took. */
export type Demo = {
	notes: Record<string, Note>;
	formats: Session[];
};

const docs = (path: string) => `https://docs.vale.sh/${path}`;

/** The formats the demo doesn't show, each with its page on docs.vale.sh. */
export const others: [string, string][] = [
	['AsciiDoc', docs('formats/asciidoc')],
	['reStructuredText', docs('formats/restructuredtext')],
	['Typst', docs('formats/typst')],
	['Jupyter', docs('formats/jupyter')],
	['MDX', docs('formats/mdx')],
	['MyST', docs('formats/myst')],
	['Markdoc', docs('formats/markdoc')],
	['Quarto', docs('formats/quarto')],
	['R Markdown', docs('formats/rmarkdown')],
	['HTML', docs('formats/html')],
	['LaTeX', docs('formats/latex')],
	['XML', docs('formats/xml')],
	['DITA', docs('formats/dita')],
	['Org', docs('formats/org')],
	['QDoc', docs('formats/qdoc')],
	['plain text', docs('formats/text')],
	['comments in other languages', docs('formats/code')]
];

// What a shell takes without quotes.
const bare = /^[\w@%+=:,./-]*$/;
const quote = (text: string) =>
	bare.test(text) ? text : `"${text.replace(/(["\\$`])/g, '\\$1')}"`;

/** The command line for `run`, as a reader would type it. */
export function shell(run: Pick<Run, 'args'>): string {
	const args = run.args.map((arg) => {
		const flag = arg.match(/^(--[\w-]+=)(.*)$/s);
		return flag && !bare.test(flag[2]) ? flag[1] + quote(flag[2]) : quote(arg);
	});
	return ['vale', ...args].join(' ');
}

/** The alert a line of printed output is about, by its message, or -1. */
export const about = (text: string, alerts: ValeAlert[]) =>
	alerts.findIndex((a) => text.includes(a.Message));

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Vale's closing line: "1 error, 3 warnings and 1 suggestion in 1 file." */
export function summary(alerts: ValeAlert[], files = 1): string {
	const n = (level: string) => alerts.filter((a) => a.Severity === level).length;
	return `${plural(n('error'), 'error')}, ${plural(n('warning'), 'warning')} and ${plural(n('suggestion'), 'suggestion')} in ${plural(alerts.length ? files : 0, 'file')}.`;
}

export type Segment =
	| { kind: 'text'; text: string }
	| { kind: 'alert'; text: string; index: number }
	| { kind: 'skip'; text: string; check: string };

/**
 * Each line of the document cut into plain text, reported spans, and near
 * misses. Spans count code points, as Vale's do, so the cuts are made on an
 * array of them.
 */
export function segments(session: Pick<Session, 'doc' | 'alerts' | 'skips'>): Segment[][] {
	return session.doc
		.replace(/\n$/, '')
		.split('\n')
		.map((text, i) => {
			const chars = [...text];
			const marks = [
				...session.alerts.flatMap((a, index) =>
					a.Line === i + 1
						? [{ from: a.Span[0], to: a.Span[1], kind: 'alert' as const, index }]
						: []
				),
				...session.skips.flatMap((s) =>
					s.line === i + 1
						? [{ from: s.span[0], to: s.span[1], kind: 'skip' as const, check: s.check }]
						: []
				)
			].sort((a, b) => a.from - b.from);

			const out: Segment[] = [];
			let at = 1;
			for (const mark of marks) {
				if (mark.from < at) continue;
				if (mark.from > at)
					out.push({ kind: 'text', text: chars.slice(at - 1, mark.from - 1).join('') });
				const cut = chars.slice(mark.from - 1, mark.to).join('');
				out.push(
					mark.kind === 'alert'
						? { kind: 'alert', text: cut, index: mark.index }
						: { kind: 'skip', text: cut, check: mark.check }
				);
				at = mark.to + 1;
			}
			if (at <= chars.length) out.push({ kind: 'text', text: chars.slice(at - 1).join('') });
			return out;
		});
}

/** Part of a line as Vale reads it: `scopes` is empty for text it skips. */
export type Read = { text: string; scopes: string[] };

/**
 * Each line of the document cut into what Vale reads, by scope, and what it
 * skips, with a label: the scopes of the line's prose (`comment › heading`),
 * `skipped` for a line Vale reads nothing of, or '' for a blank one. A space
 * between two words in the same scopes is read with them.
 */
export function reading(session: Pick<Session, 'doc' | 'scopes'>) {
	return session.doc
		.replace(/\n$/, '')
		.split('\n')
		.map((text, i) => {
			const chars = [...text];
			const words = session.scopes.filter((w) => w.line === i + 1);
			const parts: Read[] = [];
			const push = (text: string, scopes: string[]) => {
				const last = parts.at(-1);
				if (last && last.scopes.join() === scopes.join()) last.text += text;
				else parts.push({ text, scopes });
			};
			let at = 1;
			words.forEach((w, j) => {
				if (w.span[0] > at) {
					const gap = chars.slice(at - 1, w.span[0] - 1).join('');
					const prev = words[j - 1];
					push(
						gap,
						prev && /^\s+$/.test(gap) && prev.scopes.join() === w.scopes.join() ? w.scopes : []
					);
				}
				push(chars.slice(w.span[0] - 1, w.span[1]).join(''), w.scopes);
				at = w.span[1] + 1;
			});
			if (at <= chars.length) push(chars.slice(at - 1).join(''), []);

			// The line's prose, not its code spans, names it.
			const prose = words.filter((w) => !w.scopes.includes('code'));
			const label = !text.trim()
				? ''
				: !words.length
					? 'skipped'
					: (prose[0] ?? words[0]).scopes.join(' › ');
			return { parts, label };
		});
}
