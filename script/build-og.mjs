// Render each blog post's banner as a 1200x630 social card.
//
//   node script/build-og.mjs
//
// Crawlers need a raster, so the live HTML banners are mirrored here as SVG
// and rasterized with resvg into static/blog/og/<slug>.png. The files are
// committed, like lint.json, so the site builds without this toolchain. A
// post with its own `image` in the frontmatter is skipped -- that image is
// already the card. Fonts come from the system (the output is generated on
// one machine and committed), and the palette is the site's dark theme.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { parse } from 'yaml';

const root = new URL('..', import.meta.url).pathname;

const W = 1200;
const H = 630;

const C = {
	bg: '#101310',
	card: '#171b15',
	bar: '#20251d',
	border: '#2b3128',
	fg: '#f2f4ee',
	muted: '#9aa093',
	faint: '#3a4036',
	lime: '#84cc16',
	rose: '#fb7185',
	amber: '#fbbf24'
};

const MONO = 'Menlo, Monaco, monospace';
const SANS = 'Helvetica Neue, Helvetica, Arial, sans-serif';

const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// FNV-1a + mulberry32, matching PostBanner so the fallback sketch agrees.
const hash = (s) => {
	let h = 2166136261;
	for (let i = 0; i < s.length; i++) {
		h ^= s.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return h >>> 0;
};
const mulberry32 = (a) => () => {
	a |= 0;
	a = (a + 0x6d2b79f5) | 0;
	let t = Math.imul(a ^ (a >>> 15), 1 | a);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// The terminal window: x 64, y 64, 1072 wide, 336 tall; content pane inside.
const WIN = { x: 64, y: 72, w: 1072, h: 312, bar: 48 };
const PANE = { x: WIN.x + 48, y: WIN.y + WIN.bar + 32, w: WIN.w - 96, h: WIN.h - WIN.bar - 64 };

function window_(title) {
	return `
	<rect x="${WIN.x}" y="${WIN.y}" width="${WIN.w}" height="${WIN.h}" rx="18" fill="${C.card}" stroke="${C.border}" stroke-width="2"/>
	<path d="M${WIN.x} ${WIN.y + WIN.bar} h${WIN.w}" stroke="${C.border}" stroke-width="2"/>
	<rect x="${WIN.x}" y="${WIN.y}" width="${WIN.w}" height="${WIN.bar}" rx="18" fill="${C.bar}"/>
	<rect x="${WIN.x}" y="${WIN.y + 24}" width="${WIN.w}" height="${WIN.bar - 24}" fill="${C.bar}"/>
	<circle cx="${WIN.x + 32}" cy="${WIN.y + 24}" r="7" fill="${C.rose}"/>
	<circle cx="${WIN.x + 58}" cy="${WIN.y + 24}" r="7" fill="${C.amber}"/>
	<circle cx="${WIN.x + 84}" cy="${WIN.y + 24}" r="7" fill="${C.lime}"/>
	<text x="${WIN.x + 112}" y="${WIN.y + 31}" font-family="${MONO}" font-size="19" fill="${C.muted}">${esc(title)}</text>`;
}

function meter(values) {
	const max = Math.max(...values);
	const least = Math.min(...values);
	const SEGS = 20;
	const rowH = PANE.h / values.length;
	const segGap = 6;
	const countW = 110;
	const segW = (PANE.w - countW - (SEGS - 1) * segGap) / SEGS;
	let out = '';
	values.forEach((v, i) => {
		const frac = max === 0 ? 0 : v / max;
		const filled = Math.round(frac * SEGS);
		const y = PANE.y + i * rowH + (rowH - 22) / 2;
		const tone = v === least ? C.lime : frac > 0.66 ? C.rose : frac > 0.25 ? C.amber : C.lime;
		for (let s = 0; s < SEGS; s++) {
			out += `<rect x="${PANE.x + s * (segW + segGap)}" y="${y}" width="${segW}" height="22" rx="4" fill="${s < filled ? tone : C.faint}"/>`;
		}
		out += `<text x="${PANE.x + PANE.w}" y="${y + 19}" text-anchor="end" font-family="${MONO}" font-size="26" fill="${v === least ? C.lime : C.fg}" ${v === least ? 'font-weight="bold"' : ''}>${v}</text>`;
	});
	return out;
}

function view() {
	const lines = [
		{ indent: 0, key: 100, value: 0 },
		{ indent: 1, key: 55, value: 165, prose: true },
		{ indent: 1, key: 132, value: 340, prose: true, alert: '9:34' },
		{ indent: 0, key: 87, value: 0 },
		{ indent: 1, key: 46, value: 200 },
		{ indent: 2, key: 105, value: 255, prose: true },
		{ indent: 1, key: 78, value: 145 }
	];
	const rowH = PANE.h / lines.length;
	let out = '';
	lines.forEach((l, i) => {
		const y = PANE.y + i * rowH + (rowH - 18) / 2;
		const x = PANE.x + l.indent * 42;
		out += `<rect x="${x}" y="${y}" width="${l.key}" height="18" rx="4" fill="${C.muted}" opacity="0.5"/>`;
		if (l.value > 0) {
			out += `<rect x="${x + l.key + 18}" y="${y}" width="${l.value}" height="18" rx="4" fill="${l.prose ? C.lime : C.faint}"/>`;
		}
		if (l.alert) {
			out += `<circle cx="${PANE.x + PANE.w - 92}" cy="${y + 9}" r="7" fill="${C.rose}"/>`;
			out += `<text x="${PANE.x + PANE.w}" y="${y + 16}" text-anchor="end" font-family="${MONO}" font-size="22" fill="${C.rose}">${l.alert}</text>`;
		}
	});
	return out;
}

/** A document, a source file, and a data file, as PostBanner's 'spelling' motif draws them. */
function spelling() {
	const files = [
		{
			name: 'guide.md',
			lines: [
				[0, 56, 1],
				[0, 88, 1, '3:15'],
				[0, 72, 1],
				[1, 64],
				[1, 48],
				[0, 80, 1]
			]
		},
		{
			name: 'client.go',
			lines: [
				[0, 84, 1],
				[0, 70, 1, '2:24'],
				[0, 52],
				[1, 76],
				[1, 60],
				[0, 20]
			]
		},
		{
			name: 'config.yml',
			lines: [
				[0, 64, 1],
				[0, 36],
				[1, 84, 1, '3:16'],
				[1, 44],
				[1, 52],
				[0, 70, 1]
			]
		}
	];
	const gap = 40;
	const colW = (PANE.w - 2 * gap) / 3;
	const rowH = (PANE.h - 28) / 6;
	let out = '';
	files.forEach((file, c) => {
		const x0 = PANE.x + c * (colW + gap);
		out += `<text x="${x0}" y="${PANE.y + 14}" font-family="${MONO}" font-size="17" fill="${C.muted}">${file.name}</text>`;
		file.lines.forEach(([indent, w, prose, alert], i) => {
			const y = PANE.y + 28 + i * rowH + (rowH - 14) / 2;
			const x = x0 + indent * 22;
			const width = ((colW - 90) * w) / 100;
			out += `<rect x="${x}" y="${y}" width="${width}" height="14" rx="3" fill="${prose ? C.lime : C.faint}"/>`;
			if (alert) {
				out += `<circle cx="${x + width + 14}" cy="${y + 7}" r="5" fill="${C.rose}"/>`;
				out += `<text x="${x + width + 24}" y="${y + 13}" font-family="${MONO}" font-size="16" fill="${C.rose}">${alert}</text>`;
			}
		});
	});
	return out;
}

function tree() {
	const lines = [
		['', 'Std/', ''],
		['├── ', 'Abbreviations/', 'Acronyms, Latin'],
		['├── ', 'DateTime/', 'DateFormat, TimeFormat'],
		['├── ', 'Grammar/', 'Contractions, PassiveVoice'],
		['├── ', 'Punctuation/', 'OxfordComma, Ellipses, Spacing'],
		['├── ', 'Readability/', 'SentenceLength'],
		['└── ', 'Usage/', 'GenderedTerms, FirstPerson…']
	];
	const rowH = PANE.h / lines.length;
	let out = '';
	lines.forEach(([glyph, dir, rules], i) => {
		const y = PANE.y + i * rowH + rowH / 2 + 8;
		out += `<text x="${PANE.x}" y="${y}" font-family="${MONO}" font-size="25" xml:space="preserve"><tspan fill="${C.faint}">${esc(glyph)}</tspan><tspan fill="${C.lime}" font-weight="bold">${esc(dir)}</tspan><tspan fill="${C.muted}">   ${esc(rules)}</tspan></text>`;
	});
	return out;
}

function commit() {
	// A commit message as a TextFSM View reads it: subject and trailers lit,
	// the body as prose, and two alerts at their columns. Mirrors PostBanner.
	const lines = [
		['fix!: report the shortfall at the scope that fell short.', 'named', '1:56'],
		['', '', ''],
		['Zero matches leave no occurence to point at, but the scope', 'body', '3:23'],
		['has a position of its own.', 'body', ''],
		['', '', ''],
		["BREAKING CHANGE: the alert lands on the scope's first line.", 'named', ''],
		['Signed-off-by: Jane Doe <jane@example.com>', 'named', '']
	];
	const rowH = PANE.h / lines.length;
	let out = '';
	lines.forEach(([text, part, alert], i) => {
		const y = PANE.y + i * rowH + rowH / 2 + 8;
		if (text) {
			out += `<text x="${PANE.x}" y="${y}" font-family="${MONO}" font-size="22" fill="${part === 'named' ? C.lime : C.muted}" xml:space="preserve">${esc(text)}</text>`;
		}
		if (alert) {
			out += `<circle cx="${PANE.x + PANE.w - 82}" cy="${y - 7}" r="7" fill="${C.rose}"/>`;
			out += `<text x="${PANE.x + PANE.w}" y="${y}" text-anchor="end" font-family="${MONO}" font-size="22" fill="${C.rose}">${alert}</text>`;
		}
	});
	return out;
}

function testRun() {
	// A failing `vale test` case: the expected alert against the actual one, a
	// column apart, from the post's own script example. Mirrors PostBanner.
	// Each line is [text, color] runs, colored the way the terminal shows them.
	const lines = [
		[
			['✗ ', C.rose],
			['flags the fourth paragraph of a section', C.fg],
			[' — output does not match', C.muted]
		],
		[['  from  styles/House/Sections.yml', C.muted]],
		[],
		[['    - 9:1:House.Sections:Consider inserting a new section…', C.rose]],
		[['    + 7:1:House.Sections:Consider inserting a new section…', C.lime]],
		[],
		[
			['  ERROR', C.rose],
			['  1 file — 1 passed, 1 failed', C.fg]
		]
	];
	return runLines(lines);
}

function onboard() {
	// The proposal an agent shows before it writes anything: errors on the
	// first run against errors with the baseline, and the one finding left
	// standing. Mirrors PostBanner.
	return runLines([
		[['               errors  warnings', C.muted]],
		[
			['First run          ', C.fg],
			['54', C.rose],
			['       106', C.muted]
		],
		[
			['With baseline       ', C.fg],
			['5', C.lime],
			['        73', C.muted]
		],
		[],
		[
			['✓ ', C.lime],
			['12 names accepted, "we" allowed', C.fg]
		],
		[
			['✗ ', C.rose],
			['"VSCode" → "VS Code"', C.fg],
			['  creating-plugin.md:16', C.muted]
		],
		[['Apply this as a pull request?', C.lime]]
	]);
}

function scriptRule() {
	// The pattern from the post's a/an rule, and the alert it raises. Mirrors
	// PostBanner.
	return runLines([
		[['setup: |', C.muted]],
		[['  wrong := vale.pattern(["first", [', C.fg]],
		[['    ["seq", [["is", "t", "a"], ["is", "vowel", true]]],', C.lime]],
		[['    ["seq", [["is", "t", "an"], ["is", "vowel", false]]]', C.lime]],
		[['  ]])', C.fg]],
		[],
		[
			['3:26  ', C.muted],
			['error', C.rose],
			["  Write 'an' before 'hour'.", C.fg]
		]
	]);
}

function data() {
	// The post's workflow as its View reads it: names lit, settings dark, and
	// each alert at its line. Mirrors PostBanner.
	return runLines([
		[['jobs:', C.muted]],
		[['  test:', C.muted]],
		[
			['    name: ', C.muted],
			['run the tests', C.lime],
			['               6:11', C.rose]
		],
		[['    steps:', C.muted]],
		[
			['      - name: ', C.muted],
			['Check out the the code', C.lime],
			['  9:25', C.rose]
		],
		[['        uses: actions/checkout@v5', C.muted]],
		[
			['      - name: ', C.muted],
			['setup Go', C.lime],
			['               12:15', C.rose]
		]
	]);
}

function npmInstall() {
	// The install and the run from the post's example. Mirrors PostBanner.
	return runLines([
		[
			['$ ', C.lime],
			['npm install --save-dev @vale-cli/vale', C.fg]
		],
		[['added 2 packages, and audited 3 packages in 1s', C.muted]],
		[],
		[
			['$ ', C.lime],
			['npx vale docs/', C.fg]
		],
		[
			[' 3:1  ', C.muted],
			['error', C.rose],
			["  'the' is repeated!", C.fg],
			['  Vale.Repetition', C.muted]
		],
		[],
		[['✖ 1 error, 2 warnings and 1 suggestion in 1 file.', C.rose]]
	]);
}

function forms() {
	// The post's one swap, and what it suggests for each form in the example.
	// Mirrors PostBanner's 'forms' motif.
	const row = (at, found, use) => [
		[`  ${at}  `, C.muted],
		[found.padEnd(9), C.rose],
		['  →  ', C.muted],
		[use, C.lime]
	];
	return runLines([
		[['swap:', C.muted]],
		[
			['  utilize/*', C.rose],
			[': ', C.muted],
			['use/*', C.lime]
		],
		[],
		row('1:12', 'utilizes', 'uses'),
		row('1:33', 'utilized', 'used'),
		row('1:62', 'utilizing', 'using')
	]);
}

function voice() {
	// The post's finding, per 1,000 words. Mirrors PostBanner's 'voice' motif.
	// Each column is placed at its own x, so it lines up in any font.
	const rows = [
		['habit', '2022', '2026', 'now'],
		['Contractions', '11.3', '3.5', '5.7'],
		['do not, it is', '1.0', '3.7', '1.6'],
		['Colons', '1.5', '7.8', '3.9'],
		['First person', '0', '1.3', '1.0']
	];
	const cols = [PANE.x + 400, PANE.x + 540, PANE.x + 680];
	const tones = [C.lime, C.rose, C.fg];
	const rowH = (PANE.h - 40) / rows.length;
	let out = '';
	rows.forEach((r, i) => {
		const head = i === 0;
		const y = PANE.y + i * rowH + rowH / 2 + 9;
		const t = (x, text, fill, end) =>
			`<text x="${x}" y="${y}" ${end ? 'text-anchor="end"' : ''} font-family="${MONO}" font-size="26" fill="${fill}">${esc(text)}</text>`;
		out += t(PANE.x, r[0], head ? C.muted : C.fg, false);
		r.slice(1).forEach((v, j) => (out += t(cols[j], v, head ? C.muted : tones[j], true)));
	});
	out += `<text x="${PANE.x + PANE.w}" y="${PANE.y + PANE.h - 4}" text-anchor="end" font-family="${MONO}" font-size="20" fill="${C.muted}">per 1,000 words</text>`;
	return out;
}

// Lines of [text, color] runs, one row each; an empty line is a gap.
function runLines(lines) {
	const rowH = PANE.h / lines.length;
	let out = '';
	lines.forEach((runs, i) => {
		if (runs.length === 0) return;
		const y = PANE.y + i * rowH + rowH / 2 + 8;
		const spans = runs.map(([t, c]) => `<tspan fill="${c}">${esc(t)}</tspan>`).join('');
		out += `<text x="${PANE.x}" y="${y}" font-family="${MONO}" font-size="22" xml:space="preserve">${spans}</text>`;
	});
	return out;
}

function manuscript() {
	// A paper as the section rules read it: headings lit as the sections a
	// rule is scoped to, prose muted, one alert on a unit and one on a
	// heading whose section lacks a checklist item. Mirrors PostBanner.
	const lines = [
		['# A randomized trial of zetaprol in adults', 'heading', ''],
		['## Abstract', 'heading', ''],
		['Blood pressure fell 12mmHg (p = 0.002).', 'prose', '5:21'],
		['## Methods', 'heading', '7:4'],
		['Adults aged 18–65 years were eligible.', 'prose', ''],
		['## Results', 'heading', ''],
		['We analyzed 60 participants per group.', 'prose', '']
	];
	const rowH = PANE.h / lines.length;
	let out = '';
	lines.forEach(([text, part, alert], i) => {
		const y = PANE.y + i * rowH + rowH / 2 + 8;
		out += `<text x="${PANE.x}" y="${y}" font-family="${MONO}" font-size="22" fill="${part === 'heading' ? C.lime : C.muted}" xml:space="preserve">${esc(text)}</text>`;
		if (alert) {
			out += `<circle cx="${PANE.x + PANE.w - 82}" cy="${y - 7}" r="7" fill="${C.rose}"/>`;
			out += `<text x="${PANE.x + PANE.w}" y="${y}" text-anchor="end" font-family="${MONO}" font-size="22" fill="${C.rose}">${alert}</text>`;
		}
	});
	return out;
}

function sketch(seed) {
	const rand = mulberry32(hash(seed));
	const LINES = 6;
	const rows = [];
	for (let l = 0; l < LINES; l++) {
		const words = [];
		const count = 5 + Math.floor(rand() * 3);
		for (let w = 0; w < count; w++) words.push({ w: 50 + Math.floor(rand() * 130) });
		if (l === LINES - 1) words.length = Math.max(2, words.length - 3);
		rows.push(words);
	}
	const marks = ['rose', 'rose', 'lime'];
	const used = new Set();
	for (const mark of marks) {
		let l = Math.floor(rand() * LINES);
		while (used.has(l)) l = (l + 1) % LINES;
		used.add(l);
		rows[l][Math.floor(rand() * rows[l].length)].mark = mark;
	}
	const rowH = PANE.h / LINES;
	let out = '';
	rows.forEach((words, i) => {
		const y = PANE.y + i * rowH + (rowH - 18) / 2;
		let x = PANE.x;
		for (const word of words) {
			const fill = word.mark === 'rose' ? C.rose : word.mark === 'lime' ? C.lime : C.faint;
			out += `<rect x="${x}" y="${y}" width="${word.w}" height="18" rx="4" fill="${fill}"/>`;
			x += word.w + 14;
		}
	});
	return out;
}

function gate() {
	// The split the post argues for, drawn abstractly: a tangle of nodes (the
	// model) writes one rule card, and the rule becomes a gate the docs pass
	// through, where two lines are stopped with a mark. Mirrors PostBanner,
	// scaled from its 320x120 box into the pane.
	const sx = PANE.w / 320;
	const sy = PANE.h / 120;
	const S = Math.min(sx, sy);
	const ox = PANE.x + (PANE.w - 320 * S) / 2;
	const oy = PANE.y + (PANE.h - 120 * S) / 2;
	const X = (x) => ox + x * S;
	const Y = (y) => oy + y * S;
	const nodes = [
		[22, 30],
		[22, 60],
		[22, 90],
		[52, 20],
		[52, 45],
		[52, 75],
		[52, 100],
		[82, 35],
		[82, 60],
		[82, 85]
	];
	const links = [
		[0, 3],
		[0, 4],
		[1, 4],
		[1, 5],
		[2, 5],
		[2, 6],
		[3, 7],
		[4, 7],
		[4, 8],
		[5, 8],
		[5, 9],
		[6, 9]
	];
	const lines = [
		[28, 116, false],
		[44, 96, true],
		[60, 124, false],
		[76, 88, true],
		[92, 108, false]
	];
	let out = '';
	for (const [a, b] of links) {
		out += `<line x1="${X(nodes[a][0])}" y1="${Y(nodes[a][1])}" x2="${X(nodes[b][0])}" y2="${Y(nodes[b][1])}" stroke="${C.muted}" stroke-opacity="0.5" stroke-width="${1.5 * S}"/>`;
	}
	for (const [x, y] of nodes) {
		out += `<circle cx="${X(x)}" cy="${Y(y)}" r="${4.5 * S}" fill="${C.muted}" fill-opacity="0.7"/>`;
	}
	out += `<path d="M${X(86)} ${Y(60)} C ${X(104)} ${Y(60)}, ${X(108)} ${Y(60)}, ${X(124)} ${Y(60)}" stroke="${C.lime}" stroke-width="${2.5 * S}" fill="none" stroke-linecap="round"/>`;
	out += `<rect x="${X(126)}" y="${Y(40)}" width="${44 * S}" height="${40 * S}" rx="${5 * S}" fill="${C.lime}" fill-opacity="0.15" stroke="${C.lime}" stroke-width="${2 * S}"/>`;
	for (const [w, y, op] of [
		[22, 50, 1],
		[28, 58, 0.7],
		[16, 66, 0.7]
	]) {
		out += `<rect x="${X(134)}" y="${Y(y)}" width="${w * S}" height="${3.5 * S}" rx="${1.75 * S}" fill="${C.lime}" fill-opacity="${op}"/>`;
	}
	out += `<path d="M${X(170)} ${Y(60)} L ${X(190)} ${Y(60)}" stroke="${C.lime}" stroke-width="${2.5 * S}" stroke-linecap="round"/>`;
	out += `<line x1="${X(190)}" y1="${Y(14)}" x2="${X(190)}" y2="${Y(106)}" stroke="${C.lime}" stroke-width="${3 * S}" stroke-linecap="round"/>`;
	for (const [y, w, caught] of lines) {
		out += `<rect x="${X(180)}" y="${Y(y - 2.5)}" width="${(caught ? 10 : w + 10) * S}" height="${5 * S}" rx="${2.5 * S}" fill="${C.muted}" fill-opacity="0.45"/>`;
		if (caught) out += `<circle cx="${X(198)}" cy="${Y(y)}" r="${4.5 * S}" fill="${C.rose}"/>`;
	}
	return out;
}

function savings() {
	// Cumulative cost over fifty requests: resident context as straight
	// lines, rules as a band. Endpoints from the measured per-request costs.
	const labelW = 250;
	const x0 = PANE.x;
	const x1 = PANE.x + PANE.w - labelW;
	const y0 = PANE.y + PANE.h;
	const rows = [
		{ frac: 1, label: 'skill \u00b7 188,850', color: C.rose, bold: false },
		{ frac: 1535 / 3777, label: 'briefs \u00b7 76,750', color: C.amber, bold: false },
		{ frac: 735 / 3777, label: 'rules, worst \u00b7 36,750', color: C.lime, bold: false },
		{ frac: 0, label: 'rules, clean \u00b7 0', color: C.lime, bold: true }
	];
	const yFor = (frac) => y0 - frac * PANE.h;
	let out = `<polygon points="${x0},${y0} ${x1},${yFor(735 / 3777)} ${x1},${y0}" fill="${C.lime}" opacity="0.14"/>`;
	for (const r of rows) {
		out += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${yFor(r.frac)}" stroke="${r.color}" stroke-width="3"/>`;
		out += `<text x="${x1 + 16}" y="${yFor(r.frac) + 7}" font-family="${MONO}" font-size="22" ${r.bold ? 'font-weight="bold"' : ''} fill="${r.color}">${r.label}</text>`;
	}
	return out;
}

/** A page's blocks outlined and named, as PostBanner's 'markup' motif draws them. */
function markup() {
	const cell = (lit) => [
		[2, 1],
		[26, lit],
		[2, 1],
		[26, lit],
		[2, 1],
		[26, lit],
		[2, 1]
	];
	const blocks = [
		{
			name: ':heading',
			rows: [
				[0, [[12, 1], [58]]],
				[0, [[86]]],
				[0, [[62]]]
			]
		},
		{
			name: 'ul',
			rows: [
				[0, [[5, 1], [66]]],
				[0, [[5, 2], [44]], '6:1'],
				[0, [[5, 1], [58]]],
				[1, [[5, 1], [40]]]
			]
		},
		{
			name: 'table',
			rows: [
				[0, cell()],
				[0, cell(1)],
				[0, cell()],
				[0, cell()]
			]
		},
		{
			name: 'pre.fenced',
			rows: [
				[0, [[34, 1]]],
				[0, [[72]]],
				[1, [[50]]],
				[0, [[34, 1]]]
			]
		}
	];
	const gap = 24;
	const pad = 18;
	const colW = (PANE.w - 3 * gap) / 4;
	const top = PANE.y - 12;
	const boxH = PANE.h + 24;
	const rowH = (boxH - 44) / 4;
	let out = '';
	blocks.forEach((block, c) => {
		const x0 = PANE.x + c * (colW + gap);
		out += `<rect x="${x0}" y="${top}" width="${colW}" height="${boxH}" rx="10" fill="none" stroke="${C.lime}" stroke-opacity="0.4" stroke-width="2" stroke-dasharray="7 6"/>`;
		out += `<text x="${x0 + pad}" y="${top + 28}" font-family="${MONO}" font-size="17" fill="${C.muted}">${block.name}</text>`;
		const inner = colW - 2 * pad - 50;
		block.rows.forEach(([indent, parts, alert], i) => {
			const y = top + 40 + i * rowH + (rowH - 14) / 2;
			let x = x0 + pad + indent * 20;
			parts.forEach(([w, tone]) => {
				const width = (inner * w) / 100;
				out += `<rect x="${x}" y="${y}" width="${width}" height="14" rx="3" fill="${tone === 2 ? C.rose : tone ? C.lime : C.faint}"/>`;
				x += width + 5;
			});
			if (alert) {
				out += `<text x="${x + 6}" y="${y + 13}" font-family="${MONO}" font-size="16" fill="${C.rose}">${alert}</text>`;
			}
		});
	});
	return out;
}

// Rough two-line wrap for the title; 44 characters fits at 46px.
function wrap(title) {
	if (title.length <= 46) return [title];
	const words = title.split(' ');
	let first = '';
	while (words.length && (first + words[0]).length <= 46) first += words.shift() + ' ';
	return [first.trim(), words.join(' ')];
}

mkdirSync(`${root}static/blog/og`, { recursive: true });

let made = 0;
for (const file of readdirSync(`${root}src/posts`).sort()) {
	if (!file.endsWith('.md')) continue;
	const slug = file.replace(/\.md$/, '');
	const src = readFileSync(`${root}src/posts/${file}`, 'utf8');
	const meta = parse(src.match(/^---\n([\s\S]+?)\n---\n/)[1]);
	if (meta.image) continue;

	const title =
		meta.motif === 'view'
			? 'vale API.yml'
			: meta.motif === 'tree'
				? 'tree Std'
				: meta.motif === 'commit'
					? 'vale --path=COMMIT_EDITMSG'
					: meta.motif === 'manuscript'
						? 'vale trial.md'
						: meta.motif === 'test'
							? 'vale test'
							: meta.motif === 'gate'
								? 'vale docs/'
								: meta.motif === 'onboard'
									? '/vale:onboard'
									: meta.motif === 'script'
										? 'vale guide.md'
										: meta.motif === 'npm'
											? 'npm install'
											: meta.motif === 'voice'
												? 'vale.sh, 2022 / 2026 / now'
												: meta.motif === 'data'
													? 'vale ci.yml'
													: meta.motif === 'forms'
														? 'vale guide.md'
														: meta.motif === 'spelling' || meta.motif === 'markup'
															? 'vale docs/'
															: `vale ${slug}.md`;
	const art =
		meta.motif === 'savings'
			? savings()
			: meta.poster
				? meter(meta.poster)
				: meta.motif === 'view'
					? view()
					: meta.motif === 'tree'
						? tree()
						: meta.motif === 'commit'
							? commit()
							: meta.motif === 'manuscript'
								? manuscript()
								: meta.motif === 'test'
									? testRun()
									: meta.motif === 'gate'
										? gate()
										: meta.motif === 'onboard'
											? onboard()
											: meta.motif === 'script'
												? scriptRule()
												: meta.motif === 'npm'
													? npmInstall()
													: meta.motif === 'voice'
														? voice()
														: meta.motif === 'data'
															? data()
															: meta.motif === 'forms'
																? forms()
																: meta.motif === 'spelling'
																	? spelling()
																	: meta.motif === 'markup'
																		? markup()
																		: sketch(slug);

	const lines = wrap(meta.title);
	const text = lines
		.map(
			(line, i) =>
				`<text x="64" y="${516 + i * 60}" font-family="${SANS}" font-size="46" font-weight="bold" fill="${C.fg}">${esc(line)}</text>`
		)
		.join('');

	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
	<rect width="${W}" height="${H}" fill="${C.bg}"/>
	${window_(title)}
	${art}
	<text x="64" y="472" font-family="${MONO}" font-size="20" letter-spacing="4" fill="${C.lime}">THE VALE BLOG</text>
	${text}
	<text x="${W - 64}" y="${H - 44}" text-anchor="end" font-family="${MONO}" font-size="22" fill="${C.muted}">vale.sh/blog/${esc(slug)}</text>
</svg>`;

	const png = new Resvg(svg, {
		fitTo: { mode: 'width', value: W },
		font: { loadSystemFonts: true }
	}).render();
	writeFileSync(`${root}static/blog/og/${slug}.png`, png.asPng());
	made++;
}
console.log(`static/blog/og: ${made} card(s)`);
