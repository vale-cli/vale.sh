/**
 * A writer's voice, measured from their own writing and written as a Vale
 * style: the page at /tools/voice-builder.
 *
 * This is the `voice` skill of the Vale plugin (vale-cli/agent-tools,
 * skills/voice/scripts/voice.sh), for someone without a terminal. The
 * arithmetic is the script's, so a style built here and one built there from
 * the same pieces agree.
 *
 * Every count comes from Vale. A piece is linted once with a style of probes:
 * metric rules that always report and put their value in the message, beside
 * the candidate habit rules in ./voice/. Nothing here reads prose itself.
 */
import { strToU8, zipSync } from 'fflate';
import { place, type ValeAlert } from './vale';
import habits from './voice/habits.json' with { type: 'json' };

export type MeasureId = 'ease' | 'sentence' | 'paragraph' | 'long';

export type Measure = {
	id: MeasureId;
	/** The rule's file name in a built style. */
	rule: string;
	label: string;
	unit: string;
	formula: string;
	/** The rule's message; %s is the draft's own value. */
	message: (min: string, max: string) => string;
};

export const MEASURES: Measure[] = [
	{
		id: 'ease',
		rule: 'Ease',
		label: 'Reading ease',
		unit: 'Flesch score',
		formula: 'round(10 * flesch_reading_ease) / 10',
		message: (min, max) =>
			`Reading ease is %s, and the voice runs from ${min} to ${max}. Below it, shorten the longest sentences. Above it, join short sentences and explain more.`
	},
	{
		id: 'sentence',
		rule: 'SentenceLength',
		label: 'Words per sentence',
		unit: 'words',
		formula: 'round(10 * words / sentences) / 10',
		message: (min, max) =>
			`Sentences average %s words, and the voice runs from ${min} to ${max}. Below it, join the ones that share an idea. Above it, split the ones with two.`
	},
	{
		id: 'paragraph',
		rule: 'ParagraphLength',
		label: 'Sentences per paragraph',
		unit: 'sentences',
		formula: 'round(10 * sentences / paragraphs) / 10',
		message: (min, max) =>
			`Paragraphs average %s sentences, and the voice runs from ${min} to ${max}. Below it, let a point take two sentences. Above it, break after each point.`
	},
	{
		id: 'long',
		rule: 'LongWords',
		label: 'Long words',
		unit: '% of words',
		formula: 'round(1000 * long_words / words) / 10',
		message: (min, max) =>
			`%s%% of the words are long, and the voice runs from ${min} to ${max}. Below it, use the exact term where there is one. Above it, use the common word.`
	}
];

/**
 * A candidate habit rule: its name and its YAML, as it sits in ./voice/, a copy
 * of the plugin's skills/voice/styles/Voice/ made by `make voice`.
 */
export type Habit = { name: string; yaml: string };

/**
 * What each candidate looks for, in a reader's words, and its opposite where
 * it has one: the skill's habits.json, copied beside the rules.
 */
export const HABITS: Record<
	string,
	{ label: string; example: string; opposite?: string; count?: string }
> = habits;

/** The habits Vale counts itself, which a style can ask a draft to keep. */
export const COUNTED = Object.keys(HABITS).filter((name) => HABITS[name].count);

/**
 * Habits that carry words of their own: a draft can't move an aside, a
 * question, or an exclamation into a sentence it has, so a rate of them gets
 * new ones written to meet it. The brief shows them instead.
 */
export const ASIDES = ['Parenthetical', 'Question', 'Exclamation'];

/**
 * The counted habits a style can keep. How often a piece says "I", "we", or
 * "you" follows its subject, and asides read as padding when added to reach
 * a count.
 */
export const KEEPABLE = COUNTED.filter(
	(name) => !['FirstPerson', 'We', 'You', ...ASIDES].includes(name)
);

/** The asides in at least `share` of the pieces, for the brief to show. */
export const asidesOf = (readings: Reading[], share = 0.6) =>
	ASIDES.filter(
		(name) =>
			readings.length > 0 &&
			readings.filter((p) => (p.counted?.[name] ?? 0) > 0).length / readings.length >= share
	);

// A probe's name for a counted habit's rate.
const RATE = 'Rate';

/** The style a piece is measured with. It is never part of what is built. */
export const PROBE = 'Probe';

// A condition no value fails: the rule's only job is to report.
const probe = (formula: string) =>
	`extends: metric\nmessage: "%s"\nlevel: suggestion\nformula: ${formula}\ncondition: "> -1000000"\n`;

/** The probe style's files, by path under a StylesPath. */
export function probeFiles(habits: Habit[]): Record<string, string> {
	const files: Record<string, string> = { [`${PROBE}/Words.yml`]: probe('words') };
	for (const m of MEASURES) files[`${PROBE}/${m.rule}.yml`] = probe(m.formula);
	for (const h of habits) files[`${PROBE}/${h.name}.yml`] = h.yaml;
	for (const name of COUNTED) {
		files[`${PROBE}/${RATE}${name}.yml`] = probe(rateOf(HABITS[name].count!));
	}
	return files;
}

/** The .vale.ini a piece is measured under. */
export const probeConfig = (stylesPath: string) =>
	`StylesPath = ${stylesPath}\nMinAlertLevel = suggestion\n\n[*]\nBasedOnStyles = ${PROBE}\n`;

/** One piece of writing, as Vale read it. */
export type Reading = {
	words: number;
	ease: number;
	sentence: number;
	paragraph: number;
	long: number;
	/** How many times each candidate rule reported it. */
	habits: Record<string, number>;
	/** Each counted habit's rate per 1,000 words, as Vale counts it. */
	counted: Record<string, number>;
};

/** A habit count as a rate per 1,000 words, to a tenth. */
const rateOf = (count: string) => `round(10000 * ${count} / words) / 10`;

/**
 * Reads the probes' alerts for one piece. Null when Vale found no prose to
 * measure: a metric with nothing to divide by reports nothing.
 */
export function read(alerts: ValeAlert[]): Reading | null {
	const values: Record<string, number> = {};
	const habits: Record<string, number> = {};
	const counted: Record<string, number> = {};
	const rules = new Set(['Words', ...MEASURES.map((m) => m.rule)]);
	for (const alert of alerts) {
		const name = alert.Check.slice(alert.Check.indexOf('.') + 1);
		if (rules.has(name)) values[name] = Number(alert.Message);
		else if (name.startsWith(RATE) && HABITS[name.slice(RATE.length)]?.count) {
			counted[name.slice(RATE.length)] = Number(alert.Message);
		} else habits[name] = (habits[name] ?? 0) + 1;
	}
	const out = { words: values.Words, habits, counted } as Reading;
	for (const m of MEASURES) out[m.id] = values[m.rule];
	const all = [out.words, ...MEASURES.map((m) => out[m.id])];
	return all.every((v) => Number.isFinite(v)) && out.words > 0 ? out : null;
}

/** A match and the words around it. */
export type Excerpt = { before: string; match: string; after: string };

/**
 * The match at `from` to `to` with up to `pad` characters on each side, cut
 * at a word and never past the match's own line.
 */
export function excerpt(text: string, from: number, to: number, pad = 70): Excerpt {
	const start = text.lastIndexOf('\n', from - 1) + 1;
	const next = text.indexOf('\n', to);
	const end = next < 0 ? text.length : next;
	let a = Math.max(start, from - pad);
	if (a > start) {
		const space = text.indexOf(' ', a);
		if (space >= 0 && space < from) a = space + 1;
	}
	let b = Math.min(end, to + pad);
	if (b < end) {
		const space = text.lastIndexOf(' ', b);
		if (space > to) b = space;
	}
	return {
		before: (a > start ? '…' : '') + text.slice(a, from),
		match: text.slice(from, to),
		after: text.slice(to, b) + (b < end ? '…' : '')
	};
}

/** A piece without its quoted lines: someone else's words are not the writer's voice. */
export const unquoted = (text: string) => text.replace(/^[ \t]*>.*(?:\r?\n|$)/gm, '');

/** Where each habit turns up in a piece: its first few matches, as Vale placed them. */
export function evidence(text: string, alerts: ValeAlert[], most = 3): Record<string, Excerpt[]> {
	const measured = new Set(['Words', ...MEASURES.map((m) => m.rule)]);
	const out: Record<string, Excerpt[]> = {};
	for (const p of place(text, alerts)) {
		const name = p.alert.Check.slice(p.alert.Check.indexOf('.') + 1);
		if (measured.has(name)) continue;
		const list = (out[name] ??= []);
		if (list.length < most) list.push(excerpt(text, p.from, p.to));
	}
	return out;
}

const r = (n: number) => Math.round(n * 10) / 10;

export type Range = { min: number; max: number };
export type Ranges = Record<MeasureId, Range>;

/** The fewest pieces a range can be taken from. */
export const MIN_PIECES = 3;

/**
 * The range of each measure across the pieces: the mean, plus and minus `k`
 * sample standard deviations. The lowest and highest piece would be too
 * tight, since a handful of pieces never shows a voice's whole range. The
 * spread is never less than a tenth of the mean, so pieces that happen to
 * agree do not make a law.
 */
export function ranges(readings: Reading[], k = 2): Ranges {
	const out = {} as Ranges;
	for (const { id } of MEASURES) {
		const v = readings.map((p) => p[id]);
		const mean = v.reduce((a, b) => a + b, 0) / v.length;
		const sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / (v.length - 1));
		const half = Math.max(sd * k, mean / 10);
		out[id] = { min: r(mean - half), max: r(mean + half) };
	}
	return out;
}

/** How many pieces a habit must turn up in to be kept, as a share. */
export const KEEP_SHARES = [
	{ share: 0.6, label: '3 of 5' },
	{ share: 0.8, label: '4 of 5' },
	{ share: 1, label: 'Every piece' }
] as const;

/** Which of the writer's rates a kept habit asks a draft for. */
export const KEEP_FLOORS = [
	{ at: 0.2, label: 'Your low end' },
	{ at: 0.5, label: 'Your typical rate' }
] as const;

/** The value below which `p` of the sorted values fall, interpolated. */
function percentile(sorted: number[], p: number): number {
	const at = p * (sorted.length - 1);
	const lo = Math.floor(at);
	const hi = Math.min(lo + 1, sorted.length - 1);
	return sorted[lo] + (sorted[hi] - sorted[lo]) * (at - lo);
}

/**
 * The least rate to ask a draft for, for each counted habit: its rate at
 * percentile `at` among the pieces that have it, by default the 20th. A count
 * is never below zero and runs lopsided, so a standard deviation would put a
 * real habit's floor under zero. A habit missing from more pieces than `share`
 * allows is not kept, and gets 0.
 */
export function keepFloors(readings: Reading[], share = 0.8, at = 0.2): Record<string, number> {
	const out: Record<string, number> = {};
	for (const name of KEEPABLE) {
		const v = readings.map((p) => p.counted?.[name] ?? 0).sort((a, b) => a - b);
		const have = v.filter((x) => x > 0);
		out[name] = have.length && have.length / v.length >= share ? r(percentile(have, at)) : 0;
	}
	return out;
}

/**
 * The most rate to allow each kept habit: the writer's highest, so a draft
 * that leans on a habit harder than any of their pieces is held back. A
 * tighter top has an agent counting to land inside it. A habit not kept
 * gets 0.
 */
export function keepCeilings(readings: Reading[], share = 0.8): Record<string, number> {
	const out: Record<string, number> = {};
	for (const name of KEEPABLE) {
		const v = readings.map((p) => p.counted?.[name] ?? 0);
		const have = v.filter((x) => x > 0);
		out[name] = have.length && have.length / v.length >= share ? Math.max(...have) : 0;
	}
	return out;
}

/** A habit the style asks a draft to keep, the rates it allows, and one of the writer's own uses. */
export type Keep = { name: string; min: number; max: number; example?: Excerpt };

/**
 * The excerpts that show how the writer uses a habit: the first few from
 * prose, not a heading or a title line, which runs short.
 */
export const usages = (excerpts: Excerpt[] = [], most = 2) =>
	excerpts
		.filter(
			(e) =>
				!/^#/.test(e.before.trimStart()) &&
				(e.before + e.match + e.after).split(/\s+/).filter(Boolean).length >= 15
		)
		.slice(0, most);

/** The one a rule's message quotes. */
export const usage = (excerpts: Excerpt[] = []): Excerpt | undefined => usages(excerpts, 1)[0];

const flat = ({ before, match, after }: Excerpt) =>
	(before + match + after).replace(/\s+/g, ' ').trim();

/** An excerpt as a quote inside a rule's double-quoted message. */
const quoted = ({ before, match, after }: Excerpt) =>
	`“${flat({ before, match, after })}”`
		.replace(/\\/g, '\\\\')
		.replace(/"/g, '\\"')
		.replace(/%/g, '%%');

/**
 * A kept habit as a metric rule, reporting a rate under `min` or over `max`.
 * It asks only of a draft long enough to expect two at the writer's lowest
 * rate, so a short reply is left alone. A rate says how many but not where,
 * so the message quotes the writer using it.
 */
export function keepRule({ name, min, max, example }: Keep): string {
	const h = HABITS[name];
	const label = h.label.replace(/^./, (c) => c.toLowerCase()).replace(/"/g, '\\"');
	const words = Math.ceil(2000 / min);
	const top = Math.max(max, min);
	return `extends: metric\nmessage: "This draft has %s ${label} per 1,000 words, and your writing has ${f(min)} to ${f(top)}${example ? `, as in ${quoted(example)}` : ''}."\nlevel: suggestion\nformula: ${rateOf(h.count!)}\ncondition: "< ${f(min)} && words >= ${words} || result > ${f(top)} && words >= ${words}"\n`;
}

/**
 * Each piece against the ranges of the others: does the profile describe
 * writing it has not seen? One entry per piece, naming the measures it is
 * outside of.
 */
export function heldOut(readings: Reading[], k = 2): MeasureId[][] {
	return readings.map((piece, i) => {
		const rest = ranges(
			readings.filter((_, j) => j !== i),
			k
		);
		return MEASURES.map((m) => m.id).filter(
			(id) => piece[id] < rest[id].min || piece[id] > rest[id].max
		);
	});
}

/** How often each candidate reports the pieces, per 1,000 words. */
export function rates(readings: Reading[]): Record<string, number> {
	const words = readings.reduce((a, p) => a + p.words, 0);
	const counts: Record<string, number> = {};
	for (const p of readings) {
		for (const [name, n] of Object.entries(p.habits)) counts[name] = (counts[name] ?? 0) + n;
	}
	const out: Record<string, number> = {};
	if (!words) return out;
	for (const [name, n] of Object.entries(counts)) out[name] = r((1000 * n) / words);
	return out;
}

export type Verdict = { kind: 'ban' | 'require' | 'consider'; says: string };

/**
 * What a habit's two rates say. A habit shows only against writing that
 * lacks it, so there is no verdict without a contrast.
 */
export function verdict(corpus: number, contrast: number): Verdict | null {
	if (corpus === 0 && contrast >= 0.5) {
		return { kind: 'ban', says: 'Ban: your writing never does this' };
	}
	if (contrast === 0 && corpus >= 2) {
		return { kind: 'require', says: 'Yours: the other writing never does this' };
	}
	if (corpus >= 2 && corpus >= 3 * contrast) {
		return { kind: 'require', says: 'Yours: far more common in your writing' };
	}
	if (contrast >= 2 && contrast >= 3 * corpus) {
		return { kind: 'consider', says: 'Consider a ban: rare in your writing' };
	}
	return null;
}

const mean = (readings: Reading[], id: MeasureId) =>
	readings.reduce((a, p) => a + p[id], 0) / readings.length;

/**
 * The voice in a few words: what the measures and the commonest habits say,
 * as phrases to join with commas.
 */
export function portrait(readings: Reading[], rate: Record<string, number>): string[] {
	const sentence = mean(readings, 'sentence');
	const ease = mean(readings, 'ease');
	const paragraph = mean(readings, 'paragraph');
	const out = [
		`${sentence < 14 ? 'Short' : sentence <= 22 ? 'Mid-length' : 'Long'} sentences of about ${Math.round(sentence)} words`,
		ease >= 60 ? 'easy to read' : ease >= 45 ? 'some effort to read' : 'dense',
		paragraph < 2
			? 'paragraphs of a sentence or two'
			: paragraph <= 4
				? 'short paragraphs'
				: 'long paragraphs'
	];
	const who: [string, string][] = [
		['You', 'talks to “you”'],
		['We', 'speaks as “we”'],
		['FirstPerson', 'speaks as “I”']
	];
	const [name, says] = who.reduce((a, b) => ((rate[b[0]] ?? 0) > (rate[a[0]] ?? 0) ? b : a));
	if ((rate[name] ?? 0) >= 5) out.push(says);
	const [short, full] = [rate.Contracted ?? 0, rate.Uncontracted ?? 0];
	if (short >= 2 && short >= 3 * full) out.push('uses contractions');
	else if (full >= 2 && full >= 3 * short) out.push('writes words out in full');
	return out;
}

/** One thing that sets the pieces apart from the other writing. */
export type Difference = { label: string; mine: number; theirs: number; unit: string };

/**
 * What sets the pieces apart, the largest first: the measures the other
 * writing is outside the ranges of, then the habits with a verdict.
 */
export function differences(
	readings: Reading[],
	range: Ranges,
	other: Reading,
	rate: Record<string, number>,
	contrast: Record<string, number>,
	verdicts: Record<string, Verdict | null>,
	most = 5
): Difference[] {
	const measures = MEASURES.map((m) => {
		const { min, max } = range[m.id];
		const beyond = Math.max(min - other[m.id], other[m.id] - max) / (max - min || 1);
		return {
			beyond,
			label: m.label,
			mine: r(mean(readings, m.id)),
			theirs: other[m.id],
			unit: m.unit
		};
	})
		.filter((d) => d.beyond > 0)
		.sort((a, b) => b.beyond - a.beyond)
		.slice(0, 2);
	const habits = Object.entries(verdicts)
		.filter(([, v]) => v && v.kind !== 'consider')
		.map(([name]) => ({
			label: HABITS[name]?.label ?? name,
			mine: rate[name] ?? 0,
			theirs: contrast[name] ?? 0,
			unit: 'per 1,000 words'
		}))
		.sort((a, b) => Math.abs(b.mine - b.theirs) - Math.abs(a.mine - a.theirs));
	return [...measures.map(({ beyond: _, ...d }) => d), ...habits].slice(0, most);
}

/** Habits that are each other's opposite. */
export const OPPOSITE: Record<string, string> = Object.fromEntries(
	Object.entries(HABITS).flatMap(([name, h]) => (h.opposite ? [[name, h.opposite]] : []))
);

/** The verdicts, with a ban on each habit whose opposite is required. */
export function opposed(verdicts: Record<string, Verdict | null>): Record<string, Verdict | null> {
	const out = { ...verdicts };
	for (const [name, other] of Object.entries(OPPOSITE)) {
		const own = verdicts[name]?.kind;
		if (own !== 'ban' && own !== 'require' && verdicts[other]?.kind === 'require') {
			out[name] = { kind: 'ban', says: 'Ban: your writing does the opposite' };
		}
	}
	return out;
}

/**
 * The verdicts, with each habit the writer keeps marked as theirs: a habit in
 * most of their pieces is theirs, whatever the other writing does.
 */
export function withKeeps(
	verdicts: Record<string, Verdict | null>,
	floors: Record<string, number>
): Record<string, Verdict | null> {
	const out = { ...verdicts };
	for (const [name, min] of Object.entries(floors)) {
		const kind = out[name]?.kind;
		if (min > 0 && kind !== 'ban' && kind !== 'require') {
			out[name] = { kind: 'require', says: 'Yours: in most of your pieces' };
		}
	}
	return out;
}

/** A style's name as Vale and a folder can both take it. */
export function styleName(input: string): string {
	const name = input.replace(/[^A-Za-z0-9]/g, '');
	// A style named for the candidates would read as theirs.
	return /^[A-Za-z]/.test(name) && name !== PROBE ? name : 'House';
}

// A condition compares floating-point numbers, so 18 is written 18.0.
const f = (n: number) => n.toFixed(1);

/** One measure as a metric rule. One rule holds both ends of the range. */
export function measureRule(m: Measure, range: Range): string {
	const [min, max] = [f(range.min), f(range.max)];
	return `extends: metric\nmessage: "${m.message(min, max)}"\nlevel: suggestion\nformula: ${m.formula}\ncondition: "> ${max} || ${m.formula} < ${min}"\n`;
}

/**
 * The voice as a brief for an agent to read before it writes: what the
 * measures and habits say, with the writer's own sentences. A draft written
 * toward the voice needs less repair than one pushed into it afterward.
 */
export function brief(
	name: string,
	readings: Reading[],
	range: Ranges,
	rate: Record<string, number>,
	bans: Habit[],
	keeps: Keep[],
	found: Record<string, Excerpt[]> = {},
	asides: string[] = []
): string {
	const lines = [
		`# ${name}`,
		'',
		`Write in this voice: ${portrait(readings, rate)
			.join(', ')
			.replace(/^./, (c) => c.toLowerCase())}.`,
		'',
		'`vale` checks each draft against the rules beside this file. Read this before you write, so the draft starts in the voice, and expect an alert where it drifts.',
		'',
		'## How it reads',
		''
	];
	for (const m of MEASURES) {
		const { min, max } = range[m.id];
		lines.push(
			`- **${m.label}** — about ${r(mean(readings, m.id))} (${m.unit}). Keep a draft between ${min} and ${max}.`
		);
	}
	if (keeps.length) {
		lines.push(
			'',
			'## Habits to keep',
			'',
			'Use each one the way the quoted sentences do, as you draft. A habit added afterward to reach a count reads as padding.',
			''
		);
		for (const k of keeps) {
			lines.push(
				`- **${HABITS[k.name].label}** — ${f(k.min)} to ${f(Math.max(k.max, k.min))} per 1,000 words.`
			);
			for (const e of usages(found[k.name])) lines.push(`  - “${flat(e)}”`);
		}
	}
	const shown = asides.filter((name) => usages(found[name]).length);
	if (shown.length) {
		lines.push(
			'',
			'## Asides',
			'',
			'These are part of the voice, so write them in as you draft: a thought the sentence is having on the side, a question the reader would ask, a beat of enthusiasm. No rule counts them, since one added afterward reads as padding.',
			''
		);
		for (const name of shown) {
			const per = rate[name] ?? 0;
			const often = per > 0 ? `, about one every ${Math.round(1000 / per / 10) * 10} words` : '';
			lines.push(`- **${HABITS[name].label}**${often}.`);
			for (const e of usages(found[name])) lines.push(`  - “${flat(e)}”`);
		}
	}
	if (bans.length) {
		lines.push('', '## Habits to leave out', '');
		for (const h of bans) {
			const info = HABITS[h.name];
			lines.push(
				`- **${info?.label ?? h.name}**${info?.example ? ` — as in “${info.example}”` : ''}`
			);
		}
	}
	return lines.join('\n') + '\n';
}

/**
 * The built style's files, by path under a StylesPath: the four measures,
 * and each banned habit's rule with its test cases renamed to the style.
 */
export function styleFiles(
	name: string,
	range: Ranges,
	bans: Habit[],
	keeps: Keep[] = []
): Record<string, string> {
	const files: Record<string, string> = {};
	for (const m of MEASURES) files[`${name}/${m.rule}.yml`] = measureRule(m, range[m.id]);
	for (const k of keeps) files[`${name}/${k.name}.yml`] = keepRule(k);
	for (const h of bans) {
		files[`${name}/${h.name}.yml`] = h.yaml.replaceAll(`Voice.${h.name}`, `${name}.${h.name}`);
	}
	return files;
}

/**
 * The .vale.ini that applies a built style, beside a `styles` folder. With
 * `voices`, the Voices package rides along: its rules point at the phrases
 * machine-written drafts lean on, which a style built from rates cannot.
 */
export const styleConfig = (name: string, stylesPath = 'styles', voices = false) =>
	`StylesPath = ${stylesPath}\nMinAlertLevel = suggestion\n${voices ? 'Packages = Voices\n' : ''}\n[*.{md,txt}]\nBasedOnStyles = ${voices ? 'Voices, ' : ''}${name}\n`;

/** Files as a zip archive, for the engine or for a download. */
export const archive = (files: Record<string, string>): Uint8Array =>
	zipSync(Object.fromEntries(Object.entries(files).map(([path, text]) => [path, strToU8(text)])));
