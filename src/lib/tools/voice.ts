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
import type { ValeAlert } from './vale';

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

/** What each candidate looks for, in a reader's words. */
export const HABITS: Record<string, { label: string; eg: string }> = {
	Bold: { label: 'Bold text', eg: 'The cache is **always** on.' },
	Clipped: { label: 'Clipped sentences', eg: 'A statement of four words or fewer.' },
	Colon: { label: 'Colons in a sentence', eg: 'The answer is simple: the cache helps.' },
	Contracted: { label: 'Contractions', eg: 'doesn’t, it’s, we’ll' },
	Uncontracted: { label: 'Full forms', eg: 'does not, it is, we will' },
	Ellipsis: { label: 'Ellipses', eg: 'And then the report was empty…' },
	EmDash: { label: 'Em dashes', eg: 'The parser knows — and says so.' },
	Emoji: { label: 'Emoji', eg: 'The release is out 🎉' },
	Exclamation: { label: 'Exclamation marks', eg: 'It works on every site!' },
	FirstPerson: { label: '“I” and “my”', eg: 'When I launched it…' },
	We: { label: '“We” and “our”', eg: 'When we run it…' },
	You: { label: '“You” and “your”', eg: 'When you run it…' },
	Hedge: { label: 'Hedges', eg: 'might, perhaps, probably, seems' },
	Intensifier: { label: 'Intensifiers', eg: 'very, really, simply, just' },
	Latin: { label: 'Latin abbreviations', eg: 'e.g., i.e., etc.' },
	SerialComma: {
		label: 'A comma before “and” in a list',
		eg: 'the linter, the server, and the docs'
	},
	NoSerialComma: {
		label: 'No comma before “and” in a list',
		eg: 'the linter, the server and the docs'
	},
	Numeral: { label: 'Small numbers as numerals', eg: 'The rule reports 3 files.' },
	Spelled: { label: 'Small numbers in words', eg: 'The rule reports three files.' },
	NotTail: { label: '“, not …” endings', eg: 'It was the test, not the goal.' },
	Parenthetical: { label: 'Parentheses', eg: 'The file (JSON or YAML) is read once.' },
	Passive: { label: 'Passive voice', eg: 'The list is built from the file.' },
	Question: { label: 'Questions', eg: 'But what happened, exactly?' },
	Semicolon: { label: 'Semicolons', eg: 'The parser knows; it says so.' },
	StartsAnd: { label: 'Sentences that open with “And”', eg: 'And the report was empty.' },
	StartsBut: { label: 'Sentences that open with “But”', eg: 'But the report was empty.' },
	StartsSo: { label: 'Sentences that open with “So”', eg: 'So the report was empty.' },
	ThereIs: { label: 'Sentences that open with “There is”', eg: 'There is a list of every block.' },
	Transition: {
		label: 'Formal transitions',
		eg: 'However, Moreover, Furthermore, Therefore'
	}
};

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
};

/**
 * Reads the probes' alerts for one piece. Null when Vale found no prose to
 * measure: a metric with nothing to divide by reports nothing.
 */
export function read(alerts: ValeAlert[]): Reading | null {
	const values: Record<string, number> = {};
	const habits: Record<string, number> = {};
	const rules = new Set(['Words', ...MEASURES.map((m) => m.rule)]);
	for (const alert of alerts) {
		const name = alert.Check.slice(alert.Check.indexOf('.') + 1);
		if (rules.has(name)) values[name] = Number(alert.Message);
		else habits[name] = (habits[name] ?? 0) + 1;
	}
	const out = { words: values.Words, habits } as Reading;
	for (const m of MEASURES) out[m.id] = values[m.rule];
	const all = [out.words, ...MEASURES.map((m) => out[m.id])];
	return all.every((v) => Number.isFinite(v)) && out.words > 0 ? out : null;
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

/** Habits that are each other's opposite. */
export const OPPOSITE: Record<string, string> = {
	Contracted: 'Uncontracted',
	Uncontracted: 'Contracted',
	SerialComma: 'NoSerialComma',
	NoSerialComma: 'SerialComma',
	Numeral: 'Spelled',
	Spelled: 'Numeral'
};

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
 * The built style's files, by path under a StylesPath: the four measures,
 * and each banned habit's rule with its test cases renamed to the style.
 */
export function styleFiles(name: string, range: Ranges, bans: Habit[]): Record<string, string> {
	const files: Record<string, string> = {};
	for (const m of MEASURES) files[`${name}/${m.rule}.yml`] = measureRule(m, range[m.id]);
	for (const h of bans) {
		files[`${name}/${h.name}.yml`] = h.yaml.replaceAll(`Voice.${h.name}`, `${name}.${h.name}`);
	}
	return files;
}

/** The .vale.ini that applies a built style, beside a `styles` folder. */
export const styleConfig = (name: string, stylesPath = 'styles') =>
	`StylesPath = ${stylesPath}\nMinAlertLevel = suggestion\n\n[*.{md,txt}]\nBasedOnStyles = ${name}\n`;

/** Files as a zip archive, for the engine or for a download. */
export const archive = (files: Record<string, string>): Uint8Array =>
	zipSync(Object.fromEntries(Object.entries(files).map(([path, text]) => [path, strToU8(text)])));
