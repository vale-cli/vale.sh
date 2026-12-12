/**
 * The course under /learn: chapters of exercises, and how a code exercise is
 * run and judged.
 *
 * An exercise is one of three kinds. `read` explains, `choice` asks a
 * question whose every option says why it is right or wrong, and `code`
 * hands over one file of a small Vale project to edit until linting its
 * document reports exactly the alerts the exercise expects.
 */
import { fixFor, type ValeAlert } from '../tools/vale';

type Base = {
	/** Unique in the course: progress is kept by it. */
	id: string;
	title: string;
	/** Markdown. */
	body: string;
};

export type Reading = Base & { kind: 'read' };

export type Option = {
	text: string;
	/** Markdown, shown once the option is picked. */
	feedback: string;
	correct?: boolean;
};

export type Choice = Base & { kind: 'choice'; options: Option[] };

/** An alert the finished exercise reports. */
export type Expected = {
	line: number;
	match: string;
	check?: string;
	severity?: 'suggestion' | 'warning' | 'error';
	message?: string;
	/** What the alert's action puts in place of the match; empty for a removal. */
	fix?: string;
};

export type Code = Base & {
	kind: 'code';
	/** The files under the StylesPath, by their path there. */
	styles: Record<string, string>;
	/** The .vale.ini, with `StylesPath = styles` when it has styles. */
	config: string;
	/** The document that is linted, and the extension it is read as. */
	text: string;
	format?: string;
	/** What the learner edits: `config`, `text`, or a path in `styles`. */
	edit: string;
	/** The edited file as it passes. */
	solution: string;
	expect: Expected[];
	/** Phrases an edited document has to keep, so emptying it isn't a pass. */
	keep?: string[];
	/** Markdown. */
	hint: string;
};

export type Exercise = Reading | Choice | Code;

export type Chapter = {
	id: string;
	title: string;
	summary: string;
	/** The docs pages the chapter draws on. */
	docs: { title: string; href: string }[];
	exercises: Exercise[];
};

/** The file a code exercise opens with. */
export function starter(ex: Code): string {
	if (ex.edit === 'config') return ex.config;
	if (ex.edit === 'text') return ex.text;
	return ex.styles[ex.edit];
}

/** What the edited file is called on screen. */
export function fileName(ex: Code, which = ex.edit): string {
	if (which === 'config') return '.vale.ini';
	if (which === 'text') return `input.${ex.format ?? 'md'}`;
	return `styles/${which}`;
}

export type Staged = {
	/** Files to unpack at the StylesPath. */
	files: Record<string, string>;
	config: string;
	text: string;
	format: string;
};

/**
 * The project as the engine lints it, with the learner's file in place.
 *
 * The engine's filesystem is absolute, so the configuration's StylesPath is
 * replaced by `root`, where the files are unpacked. A project with no styles
 * has no StylesPath: one that names a missing directory fails to load.
 */
export function stage(ex: Code, edited: string, root: string): Staged {
	const files = { ...ex.styles };
	let config = ex.config;
	let text = ex.text;
	if (ex.edit === 'config') config = edited;
	else if (ex.edit === 'text') text = edited;
	else files[ex.edit] = edited;

	const lines = config.split('\n').filter((l) => !/^\s*StylesPath\s*=/.test(l));
	if (Object.keys(files).length) lines.unshift(`StylesPath = ${root}`);

	return { files, config: lines.join('\n'), text, format: ex.format ?? 'md' };
}

export type Verdict = {
	pass: boolean;
	/** Each expected alert, and whether it was reported. */
	goals: { want: Expected; met: boolean }[];
	/** Alerts the exercise doesn't expect. */
	extra: ValeAlert[];
	/** Phrases the document was meant to keep and lost. */
	dropped: string[];
};

const meets = (alert: ValeAlert, want: Expected) =>
	alert.Line === want.line &&
	alert.Match === want.match &&
	(want.check === undefined || alert.Check === want.check) &&
	(want.severity === undefined || alert.Severity === want.severity) &&
	(want.message === undefined || alert.Message === want.message) &&
	(want.fix === undefined || fixFor(alert)?.replacement === want.fix);

/** Compares a run's alerts with what the exercise expects. */
export function judge(ex: Code, alerts: ValeAlert[], edited: string): Verdict {
	const left = [...alerts];
	const goals = ex.expect.map((want) => {
		const at = left.findIndex((a) => meets(a, want));
		if (at >= 0) left.splice(at, 1);
		return { want, met: at >= 0 };
	});
	const dropped = ex.edit === 'text' ? (ex.keep ?? []).filter((k) => !edited.includes(k)) : [];
	return {
		pass: goals.every((g) => g.met) && left.length === 0 && dropped.length === 0,
		goals,
		extra: left,
		dropped
	};
}
