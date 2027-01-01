<script lang="ts">
	// Every post gets a banner by construction, drawn as a small terminal
	// window. Precedence: an `image` from the frontmatter wins outright; a
	// named `motif` draws the post's subject; `poster` numbers render as a
	// token meter (after Claude-Code-Usage-Monitor's gauges) with the real
	// counts beside the bars -- the cover is the finding. Everything else
	// gets a prose sketch generated from the slug: a document with a few
	// flagged spans, which is what a Vale blog post is about. The meter never
	// renders without real numbers, so no banner shows a made-up figure. All
	// deterministic, so server and client render alike; theme tokens keep
	// dark mode free.
	let {
		seed,
		image,
		values,
		motif,
		alt = '',
		class: klass = ''
	}: {
		seed: string;
		image?: string;
		values?: number[];
		// A named subject illustration, drawn in the same terminal window.
		// 'view': a structured file whose prose fields alone light up.
		// 'tree': a library of rules as a directory tree.
		// 'savings': cumulative token cost, resident lines against the rules band.
		// 'commit': a commit message read as subject, body, and trailers.
		// 'manuscript': a paper's headings as the sections a rule is scoped to.
		// 'compass': the four kinds of documentation on their two axes.
		// 'spelling': a document, a source file, and a data file, prose lit and code dark, one alert each.
		// 'markup': a page's blocks outlined and named, markers lit and prose dark, one alert on a marker.
		// 'test': a failing `vale test` case, expected against actual.
		// 'gate': a rule being written on the left, the alerts it raised on the right.
		// 'onboard': an agent's setup proposal, errors before and after the baseline.
		// 'script': a rule's setup with its token pattern, and the alert it raises.
		// 'npm': the package installed as a dev dependency, then run with npx.
		// 'data': a workflow file with its names lit, settings dark, and the post's three alerts.
		// 'forms': one swap with affix flags, and the replacement each form gets.
		// 'voice': the habits the Site style checks, in the 2022 docs, Claude's 2026 copy, and the copy now.
		motif?: string;
		alt?: string;
		class?: string;
	} = $props();

	// FNV-1a: a stable hash so a seed always yields the same picture.
	const hash = (s: string) => {
		let h = 2166136261;
		for (let i = 0; i < s.length; i++) {
			h ^= s.charCodeAt(i);
			h = Math.imul(h, 16777619);
		}
		return h >>> 0;
	};

	const mulberry32 = (a: number) => () => {
		a |= 0;
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};

	const SEGS = 20;
	const segs = Array.from({ length: SEGS }, (_, s) => s);

	type Row = { frac: number; count: number; min: boolean };

	// The meter: only for real numbers from the frontmatter.
	const rows = $derived.by((): Row[] => {
		if (!values || values.length < 2) return [];
		const max = Math.max(...values);
		const least = Math.min(...values);
		return values.map((v) => ({ frac: max === 0 ? 0 : v / max, count: v, min: v === least }));
	});

	// The monitor's traffic-light read: a full gauge is the expensive one.
	const tone = (r: Row) => {
		if (r.min) return 'bg-lime-500';
		if (r.frac > 0.66) return 'bg-rose-400';
		if (r.frac > 0.25) return 'bg-amber-400';
		return 'bg-lime-500';
	};

	// The fallback: a page of prose sketched as word-bars, with a couple of
	// spans marked the way alerts are. No numbers, because there are none.
	type Word = { w: number; mark?: 'rose' | 'lime' };
	type ProseLine = Word[];

	const prose = $derived.by((): ProseLine[] => {
		const rand = mulberry32(hash(seed));
		const lines: ProseLine[] = [];
		const LINES = 6;
		for (let l = 0; l < LINES; l++) {
			const words: Word[] = [];
			const count = 4 + Math.floor(rand() * 3);
			for (let w = 0; w < count; w++) {
				words.push({ w: 16 + Math.floor(rand() * 48) });
			}
			// The last line runs short, like a paragraph's end.
			if (l === LINES - 1) words.length = Math.max(2, words.length - 3);
			lines.push(words);
		}
		// Flag two spans rose and one lime, never on the same line.
		const marks: Array<'rose' | 'rose' | 'lime'> = ['rose', 'rose', 'lime'];
		const used = new Set<number>();
		for (const mark of marks) {
			let l = Math.floor(rand() * LINES);
			while (used.has(l)) l = (l + 1) % LINES;
			used.add(l);
			lines[l][Math.floor(rand() * lines[l].length)].mark = mark;
		}
		return lines;
	});

	// The 'view' motif: a YAML document sketched as indented bars. Structure
	// stays gray; the prose fields a View extracts are lit, and one carries an
	// alert at its exact location -- the whole tutorial in one picture.
	// Widths are hand-set to read as the Petstore example, not generated.
	type ViewLine = { indent: number; key: number; value: number; prose?: boolean; alert?: string };

	const viewLines: ViewLine[] = [
		{ indent: 0, key: 44, value: 0 },
		{ indent: 1, key: 24, value: 72, prose: true },
		{ indent: 1, key: 58, value: 148, prose: true, alert: '9:34' },
		{ indent: 0, key: 38, value: 0 },
		{ indent: 1, key: 20, value: 88 },
		{ indent: 2, key: 46, value: 112, prose: true },
		{ indent: 1, key: 34, value: 64 }
	];

	// The 'tree' motif: the Std library as its actual directory tree. Real
	// text, because the tree IS the taxonomy -- abstract bars sell it short.
	type TreeLine = { glyph: string; dir: string; rules: string };

	const treeLines: TreeLine[] = [
		{ glyph: '', dir: 'Std/', rules: '' },
		{ glyph: '├── ', dir: 'Abbreviations/', rules: 'Acronyms, Latin' },
		{ glyph: '├── ', dir: 'DateTime/', rules: 'DateFormat, TimeFormat' },
		{ glyph: '├── ', dir: 'Grammar/', rules: 'Contractions, PassiveVoice' },
		{ glyph: '├── ', dir: 'Punctuation/', rules: 'OxfordComma, Ellipses, Spacing' },
		{ glyph: '├── ', dir: 'Readability/', rules: 'SentenceLength' },
		{ glyph: '└── ', dir: 'Usage/', rules: 'GenderedTerms, FirstPerson…' }
	];

	// The 'commit' motif: a commit message as a TextFSM View reads it. Real
	// text, because the parts are the point: the subject and trailers a View
	// names are lit, the body is prose, and two alerts sit at their columns.
	type CommitLine = { text: string; part?: 'named' | 'body'; alert?: string };

	const commitLines: CommitLine[] = [
		{
			text: 'fix!: report the shortfall at the scope that fell short.',
			part: 'named',
			alert: '1:56'
		},
		{ text: '' },
		{
			text: 'Zero matches leave no occurence to point at, but the scope',
			part: 'body',
			alert: '3:23'
		},
		{ text: 'has a position of its own.', part: 'body' },
		{ text: '' },
		{ text: "BREAKING CHANGE: the alert lands on the scope's first line.", part: 'named' },
		{ text: 'Signed-off-by: Jane Doe <jane@example.com>', part: 'named' }
	];

	// The 'test' motif: a failing `vale test` case, from the post's script
	// example. Each line is runs of text colored the way the terminal shows
	// them; the card in script/build-og.mjs draws the same lines.
	type TestRun = { text: string; tone: 'fail' | 'name' | 'muted' | 'got' };

	const testLines: TestRun[][] = [
		[
			{ text: '✗ ', tone: 'fail' },
			{ text: 'flags the fourth paragraph of a section', tone: 'name' },
			{ text: ' — output does not match', tone: 'muted' }
		],
		[{ text: '  from  styles/House/Sections.yml', tone: 'muted' }],
		[],
		[{ text: '    - 9:1:House.Sections:Consider inserting a new section…', tone: 'fail' }],
		[{ text: '    + 7:1:House.Sections:Consider inserting a new section…', tone: 'got' }],
		[],
		[
			{ text: '  ERROR', tone: 'fail' },
			{ text: '  1 file — 1 passed, 1 failed', tone: 'name' }
		]
	];

	// The 'onboard' motif: the proposal an agent shows before it writes
	// anything, from the post's run on Vale's docs. The errors column is the
	// picture: 54 on the first run, 5 with the baseline, and the one finding
	// left standing.
	const onboardLines: TestRun[][] = [
		[{ text: '               errors  warnings', tone: 'muted' }],
		[
			{ text: 'First run          ', tone: 'name' },
			{ text: '54', tone: 'fail' },
			{ text: '       106', tone: 'muted' }
		],
		[
			{ text: 'With baseline       ', tone: 'name' },
			{ text: '5', tone: 'got' },
			{ text: '        73', tone: 'muted' }
		],
		[],
		[
			{ text: '✓ ', tone: 'got' },
			{ text: '12 names accepted, "we" allowed', tone: 'name' }
		],
		[
			{ text: '✗ ', tone: 'fail' },
			{ text: '"VSCode" → "VS Code"', tone: 'name' },
			{ text: '  creating-plugin.md:16', tone: 'muted' }
		],
		[{ text: 'Apply this as a pull request?', tone: 'got' }]
	];

	// The 'script' motif: the pattern from the post's a/an rule, and the
	// alert it raises on the example page.
	const scriptLines: TestRun[][] = [
		[{ text: 'setup: |', tone: 'muted' }],
		[{ text: '  wrong := vale.pattern(["first", [', tone: 'name' }],
		[{ text: '    ["seq", [["is", "t", "a"], ["is", "vowel", true]]],', tone: 'got' }],
		[{ text: '    ["seq", [["is", "t", "an"], ["is", "vowel", false]]]', tone: 'got' }],
		[{ text: '  ]])', tone: 'name' }],
		[],
		[
			{ text: '3:26  ', tone: 'muted' },
			{ text: 'error', tone: 'fail' },
			{ text: "  Write 'an' before 'hour'.", tone: 'name' }
		]
	];

	// The 'npm' motif: the install and the run from the post's example.
	const npmLines: TestRun[][] = [
		[
			{ text: '$ ', tone: 'got' },
			{ text: 'npm install --save-dev @vale-cli/vale', tone: 'name' }
		],
		[{ text: 'added 2 packages, and audited 3 packages in 1s', tone: 'muted' }],
		[],
		[
			{ text: '$ ', tone: 'got' },
			{ text: 'npx vale docs/', tone: 'name' }
		],
		[
			{ text: ' 3:1  ', tone: 'muted' },
			{ text: 'error', tone: 'fail' },
			{ text: "  'the' is repeated!", tone: 'name' },
			{ text: '  Vale.Repetition', tone: 'muted' }
		],
		[],
		[{ text: '✖ 1 error, 2 warnings and 1 suggestion in 1 file.', tone: 'fail' }]
	];

	// The 'data' motif: the post's workflow as its View reads it. The names
	// are lit, the settings are dark, and each alert is at its line.
	const dataLines: TestRun[][] = [
		[{ text: 'jobs:', tone: 'muted' }],
		[{ text: '  test:', tone: 'muted' }],
		[
			{ text: '    name: ', tone: 'muted' },
			{ text: 'run the tests', tone: 'got' },
			{ text: '               6:11', tone: 'fail' }
		],
		[{ text: '    steps:', tone: 'muted' }],
		[
			{ text: '      - name: ', tone: 'muted' },
			{ text: 'Check out the the code', tone: 'got' },
			{ text: '  9:25', tone: 'fail' }
		],
		[{ text: '        uses: actions/checkout@v5', tone: 'muted' }],
		[
			{ text: '      - name: ', tone: 'muted' },
			{ text: 'setup Go', tone: 'got' },
			{ text: '               12:15', tone: 'fail' }
		]
	];

	// The 'forms' motif: the post's one swap, and what it suggests for each
	// form in the example.
	const formsLines: TestRun[][] = [
		[{ text: 'swap:', tone: 'muted' }],
		[
			{ text: '  utilize/*', tone: 'fail' },
			{ text: ': ', tone: 'muted' },
			{ text: 'use/*', tone: 'got' }
		],
		[],
		[
			{ text: '  1:12  ', tone: 'muted' },
			{ text: 'utilizes ', tone: 'fail' },
			{ text: '  →  ', tone: 'muted' },
			{ text: 'uses', tone: 'got' }
		],
		[
			{ text: '  1:33  ', tone: 'muted' },
			{ text: 'utilized ', tone: 'fail' },
			{ text: '  →  ', tone: 'muted' },
			{ text: 'used', tone: 'got' }
		],
		[
			{ text: '  1:62  ', tone: 'muted' },
			{ text: 'utilizing', tone: 'fail' },
			{ text: '  →  ', tone: 'muted' },
			{ text: 'using', tone: 'got' }
		]
	];

	// The 'voice' motif: the post's finding, per 1,000 words. The 2022 docs
	// are the voice (lime), the 2026 copy is Claude's (rose), and the last
	// column is the copy after the rewrite.
	const voiceLines: TestRun[][] = [
		[{ text: 'habit           2022   2026    now', tone: 'muted' }],
		[
			{ text: 'Contractions', tone: 'name' },
			{ text: '    11.3', tone: 'got' },
			{ text: '    3.5', tone: 'fail' },
			{ text: '    5.7', tone: 'name' }
		],
		[
			{ text: 'do not, it is', tone: 'name' },
			{ text: '    1.0', tone: 'got' },
			{ text: '    3.7', tone: 'fail' },
			{ text: '    1.6', tone: 'name' }
		],
		[
			{ text: 'Colons', tone: 'name' },
			{ text: '           1.5', tone: 'got' },
			{ text: '    7.8', tone: 'fail' },
			{ text: '    3.9', tone: 'name' }
		],
		[
			{ text: 'First person', tone: 'name' },
			{ text: '       0', tone: 'got' },
			{ text: '    1.3', tone: 'fail' },
			{ text: '    1.0', tone: 'name' }
		],
		[],
		[{ text: 'per 1,000 words', tone: 'muted' }]
	];

	const toneClass = {
		fail: 'text-rose-600 dark:text-rose-400',
		name: 'text-foreground',
		muted: 'text-muted-foreground',
		got: 'text-lime-600 dark:text-lime-400'
	};

	// The 'manuscript' motif: a paper as the section rules read it. Real
	// text, because the headings are the point: each opens a section a rule
	// can be scoped to, and two alerts sit where a checklist item is missing
	// and a unit lacks its space.
	type ManuscriptLine = { text: string; part?: 'heading' | 'prose'; alert?: string };

	const manuscriptLines: ManuscriptLine[] = [
		{ text: '# A randomized trial of zetaprol in adults', part: 'heading' },
		{ text: '## Abstract', part: 'heading' },
		{ text: 'Blood pressure fell 12mmHg (p = 0.002).', part: 'prose', alert: '5:21' },
		{ text: '## Methods', part: 'heading', alert: '7:4' },
		{ text: 'Adults aged 18–65 years were eligible.', part: 'prose' },
		{ text: '## Results', part: 'heading' },
		{ text: 'We analyzed 60 participants per group.', part: 'prose' }
	];

	// The 'compass' motif: Diátaxis's two-by-two, with one alert in each
	// cell -- a page of each kind, caught slipping into another.
	const compassCells = [
		{ label: 'Tutorial', tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300', alert: '5:60' },
		{ label: 'How-to', tone: 'bg-lime-500/15 text-lime-700 dark:text-lime-300', alert: '3:15' },
		{
			label: 'Explanation',
			tone: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
			alert: '7:4'
		},
		{ label: 'Reference', tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300', alert: '5:1' }
	];

	// The 'savings' motif: line endpoints as percentages of the tallest line,
	// from the measured per-request costs (skill 3,777 / briefs 1,535 / a
	// full alert report 735). Lines scale to the box; labels stay HTML.
	const savings = [
		{ y: 0, label: 'skill 189k', cls: 'text-rose-400', line: 'rgb(251 113 133)' },
		{ y: 59.4, label: 'briefs 77k', cls: 'text-amber-400', line: 'rgb(251 191 36)' },
		{
			y: 80.5,
			label: 'rules ≤37k',
			cls: 'text-lime-600 dark:text-lime-400',
			line: 'rgb(132 204 22)'
		},
		{
			y: 100,
			label: 'clean 0',
			cls: 'font-bold text-lime-600 dark:text-lime-400',
			line: 'rgb(132 204 22)'
		}
	];

	// The 'spelling' motif: a Markdown page, a Go file, and a YAML file
	// sketched as bars. Prose is lit and everything else is dark -- a fenced
	// block, the code between comments, the keys and values that aren't
	// prose -- and each file carries one alert, in its prose: the post's
	// argument across its three kinds of file. Widths are hand-set to read
	// as the files.
	type SpellingLine = { indent: number; w: number; prose?: boolean; alert?: string };
	type SpellingFile = { name: string; lines: SpellingLine[] };

	const spellingFiles: SpellingFile[] = [
		{
			name: 'guide.md',
			lines: [
				{ indent: 0, w: 56, prose: true },
				{ indent: 0, w: 88, prose: true, alert: '3:15' },
				{ indent: 0, w: 72, prose: true },
				{ indent: 1, w: 64 },
				{ indent: 1, w: 48 },
				{ indent: 0, w: 80, prose: true }
			]
		},
		{
			name: 'client.go',
			lines: [
				{ indent: 0, w: 84, prose: true },
				{ indent: 0, w: 70, prose: true, alert: '2:24' },
				{ indent: 0, w: 52 },
				{ indent: 1, w: 76 },
				{ indent: 1, w: 60 },
				{ indent: 0, w: 20 }
			]
		},
		{
			name: 'config.yml',
			lines: [
				{ indent: 0, w: 64, prose: true },
				{ indent: 0, w: 36 },
				{ indent: 1, w: 84, prose: true, alert: '3:16' },
				{ indent: 1, w: 44 },
				{ indent: 1, w: 52 },
				{ indent: 0, w: 70, prose: true }
			]
		}
	];

	// The 'markup' motif: a Markdown page as the blocks a rule is handed.
	// The reverse of 'spelling': the markers are lit and the prose is dark,
	// each block is outlined and named by its selector, and the one alert is
	// on a marker. Widths are hand-set to read as the blocks.
	type MarkupPart = { w: number; lit?: boolean; bad?: boolean };
	type MarkupRow = { indent?: number; parts: MarkupPart[]; alert?: string };
	type MarkupBlock = { name: string; rows: MarkupRow[] };

	const cell = (lit?: boolean): MarkupPart[] => [
		{ w: 2, lit: true },
		{ w: 26, lit },
		{ w: 2, lit: true },
		{ w: 26, lit },
		{ w: 2, lit: true },
		{ w: 26, lit },
		{ w: 2, lit: true }
	];

	const markupBlocks: MarkupBlock[] = [
		{
			name: ':heading',
			rows: [
				{ parts: [{ w: 12, lit: true }, { w: 58 }] },
				{ parts: [{ w: 86 }] },
				{ parts: [{ w: 62 }] }
			]
		},
		{
			name: 'ul',
			rows: [
				{ parts: [{ w: 5, lit: true }, { w: 66 }] },
				{ parts: [{ w: 5, bad: true }, { w: 44 }], alert: '6:1' },
				{ parts: [{ w: 5, lit: true }, { w: 58 }] },
				{ indent: 1, parts: [{ w: 5, lit: true }, { w: 40 }] }
			]
		},
		{
			name: 'table',
			rows: [{ parts: cell() }, { parts: cell(true) }, { parts: cell() }, { parts: cell() }]
		},
		{
			name: 'pre.fenced',
			rows: [
				{ parts: [{ w: 34, lit: true }] },
				{ parts: [{ w: 72 }] },
				{ indent: 1, parts: [{ w: 50 }] },
				{ parts: [{ w: 34, lit: true }] }
			]
		}
	];

	// The 'gate' motif: the split the post argues for, drawn abstractly.
	// On the left, a tangle of nodes (the model) resolves into one line that
	// writes a small rule card. From the card, a straight gate runs down the
	// right, and lines of text pass through it; the ones a rule catches stop
	// at the gate with a mark. The OG card in script/build-og.mjs draws the
	// same picture.
	const gateNodes = [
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
	const gateLinks: [number, number][] = [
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
	// Document lines on the right: y, width, and whether the gate stops one.
	const gateLines = [
		{ y: 28, w: 116, caught: false },
		{ y: 44, w: 96, caught: true },
		{ y: 60, w: 124, caught: false },
		{ y: 76, w: 88, caught: true },
		{ y: 92, w: 108, caught: false }
	];

	const title = $derived(
		motif === 'view'
			? 'vale API.yml'
			: motif === 'tree'
				? 'tree Std'
				: motif === 'commit'
					? 'vale --path=COMMIT_EDITMSG'
					: motif === 'manuscript'
						? 'vale trial.md'
						: motif === 'compass'
							? 'vale docs/'
							: motif === 'spelling' || motif === 'markup'
								? 'vale docs/'
								: motif === 'test'
									? 'vale test'
									: motif === 'gate'
										? 'vale docs/'
										: motif === 'onboard'
											? '/vale:onboard'
											: motif === 'script'
												? 'vale guide.md'
												: motif === 'npm'
													? 'npm install'
													: motif === 'voice'
														? 'vale.sh, 2022 / 2026 / now'
														: motif === 'data'
															? 'vale ci.yml'
															: motif === 'forms'
																? 'vale guide.md'
																: `vale ${seed}.md`
	);
</script>

<div class={klass}>
	{#if image}
		<img src={image} {alt} class="block h-full w-full object-cover" />
	{:else}
		<div class="flex h-full w-full flex-col bg-card" role="presentation" aria-hidden="true">
			<div class="flex shrink-0 items-center gap-1.5 bg-muted/60 px-3 py-1.5">
				<span class="h-2 w-2 rounded-full bg-rose-400"></span>
				<span class="h-2 w-2 rounded-full bg-amber-400"></span>
				<span class="h-2 w-2 rounded-full bg-lime-500"></span>
				<span class="ml-2 truncate font-mono text-[10px] text-muted-foreground">{title}</span>
			</div>

			{#if motif === 'view'}
				<div class="flex min-h-0 flex-1 flex-col justify-evenly gap-1 px-4 py-3">
					{#each viewLines as line, i (i)}
						<div class="flex items-center gap-2" style="padding-left: {line.indent * 18}px">
							<span class="h-2 shrink-0 rounded-[2px] bg-foreground/25" style="width: {line.key}px"
							></span>
							{#if line.value > 0}
								<span
									class="h-2 rounded-[2px] {line.prose ? 'bg-lime-500' : 'bg-foreground/10'}"
									style="width: {line.value}px"
								></span>
							{/if}
							{#if line.alert}
								<span class="ml-auto flex shrink-0 items-center gap-1.5 font-mono text-[10px]">
									<span class="h-1.5 w-1.5 rounded-full bg-rose-400"></span>
									<span class="text-rose-400">{line.alert}</span>
								</span>
							{/if}
						</div>
					{/each}
				</div>
			{:else if motif === 'spelling'}
				<div class="grid min-h-0 flex-1 grid-cols-3 gap-3 px-4 py-3">
					{#each spellingFiles as file (file.name)}
						<div class="flex min-w-0 flex-col justify-evenly gap-1">
							<span class="truncate font-mono text-[9px] text-muted-foreground">{file.name}</span>
							{#each file.lines as line, i (i)}
								<div class="flex items-center gap-1.5" style="padding-left: {line.indent * 10}px">
									<span
										class="h-2 shrink-0 rounded-[2px] {line.prose
											? 'bg-lime-500'
											: 'bg-foreground/15'}"
										style="width: {line.w}%"
									></span>
									{#if line.alert}
										<span class="flex shrink-0 items-center gap-1 font-mono text-[9px]">
											<span class="h-1.5 w-1.5 rounded-full bg-rose-400"></span>
											<span class="text-rose-400">{line.alert}</span>
										</span>
									{/if}
								</div>
							{/each}
						</div>
					{/each}
				</div>
			{:else if motif === 'markup'}
				<div class="grid min-h-0 flex-1 grid-cols-4 gap-2 px-4 py-3">
					{#each markupBlocks as block (block.name)}
						<div
							class="flex min-w-0 flex-col justify-evenly gap-1 rounded-md border border-dashed border-lime-500/40 px-2 py-1"
						>
							<span class="truncate font-mono text-[9px] text-muted-foreground">{block.name}</span>
							{#each block.rows as row, i (i)}
								<div
									class="flex items-center gap-[3px]"
									style="padding-left: {(row.indent ?? 0) * 8}px"
								>
									{#each row.parts as part, j (j)}
										<span
											class="h-2 shrink-0 rounded-[2px] {part.bad
												? 'bg-rose-400'
												: part.lit
													? 'bg-lime-500'
													: 'bg-foreground/15'}"
											style="width: {part.w}%"
										></span>
									{/each}
									{#if row.alert}
										<span class="ml-0.5 shrink-0 font-mono text-[9px] text-rose-400"
											>{row.alert}</span
										>
									{/if}
								</div>
							{/each}
						</div>
					{/each}
				</div>
			{:else if motif === 'compass'}
				<div class="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-1.5 p-3">
					{#each compassCells as cell (cell.label)}
						<div class="flex flex-col justify-between rounded-md px-2.5 py-2 {cell.tone}">
							<span class="text-[10px] font-semibold sm:text-[11px]">{cell.label}</span>
							<span class="flex items-center gap-1 font-mono text-[10px]">
								<span class="h-1.5 w-1.5 rounded-full bg-rose-400"></span>
								<span class="text-rose-400">{cell.alert}</span>
							</span>
						</div>
					{/each}
				</div>
			{:else if motif === 'tree'}
				<div
					class="flex min-h-0 flex-1 flex-col justify-center overflow-hidden px-4 py-2 font-mono text-[10px] leading-[1.6] sm:text-[11px]"
				>
					{#each treeLines as line (line.dir)}
						<div class="flex whitespace-pre">
							<span class="text-muted-foreground/50">{line.glyph}</span>
							<span class="font-medium text-lime-600 dark:text-lime-400">{line.dir}</span>
							{#if line.rules}
								<span class="ml-3 truncate text-muted-foreground">{line.rules}</span>
							{/if}
						</div>
					{/each}
				</div>
			{:else if motif === 'commit'}
				<div
					class="flex min-h-0 flex-1 flex-col justify-center overflow-hidden px-4 py-2 font-mono text-[10px] leading-[1.6] sm:text-[11px]"
				>
					{#each commitLines as line, i (i)}
						<div class="flex items-center whitespace-pre">
							<span
								class={line.part === 'named'
									? 'text-lime-600 dark:text-lime-400'
									: 'text-muted-foreground'}>{line.text || ' '}</span
							>
							{#if line.alert}
								<span class="ml-auto flex shrink-0 items-center gap-1.5 pl-3">
									<span class="h-1.5 w-1.5 rounded-full bg-rose-400"></span>
									<span class="text-rose-400">{line.alert}</span>
								</span>
							{/if}
						</div>
					{/each}
				</div>
			{:else if motif === 'test' || motif === 'onboard' || motif === 'script' || motif === 'npm' || motif === 'voice' || motif === 'data' || motif === 'forms'}
				<div
					class="flex min-h-0 flex-1 flex-col justify-center overflow-hidden px-4 py-2 font-mono text-[10px] leading-[1.6] sm:text-[11px]"
				>
					{#each motif === 'test' ? testLines : motif === 'script' ? scriptLines : motif === 'npm' ? npmLines : motif === 'voice' ? voiceLines : motif === 'data' ? dataLines : motif === 'forms' ? formsLines : onboardLines as runs, i (i)}
						<div class="truncate whitespace-pre">
							{#each runs as run, j (j)}<span class={toneClass[run.tone]}>{run.text}</span
								>{:else}{' '}{/each}
						</div>
					{/each}
				</div>
			{:else if motif === 'manuscript'}
				<div
					class="flex min-h-0 flex-1 flex-col justify-center overflow-hidden px-4 py-2 font-mono text-[10px] leading-[1.6] sm:text-[11px]"
				>
					{#each manuscriptLines as line, i (i)}
						<div class="flex items-center whitespace-pre">
							<span
								class={line.part === 'heading'
									? 'font-medium text-lime-600 dark:text-lime-400'
									: 'text-muted-foreground'}>{line.text}</span
							>
							{#if line.alert}
								<span class="ml-auto flex shrink-0 items-center gap-1.5 pl-3">
									<span class="h-1.5 w-1.5 rounded-full bg-rose-400"></span>
									<span class="text-rose-400">{line.alert}</span>
								</span>
							{/if}
						</div>
					{/each}
				</div>
			{:else if motif === 'gate'}
				<div class="flex min-h-0 flex-1 items-center px-4 py-2">
					<svg viewBox="0 0 320 120" class="h-full w-full" role="presentation" aria-hidden="true">
						<!-- The model: a tangle of nodes. -->
						{#each gateLinks as [a, b], i (i)}
							<line
								x1={gateNodes[a][0]}
								y1={gateNodes[a][1]}
								x2={gateNodes[b][0]}
								y2={gateNodes[b][1]}
								class="stroke-foreground/25"
								stroke-width="1.5"
							/>
						{/each}
						{#each gateNodes as [x, y], i (i)}
							<circle cx={x} cy={y} r="4.5" class="fill-foreground/35" />
						{/each}
						<!-- One line out of the tangle writes the rule. -->
						<path
							d="M86 60 C 104 60, 108 60, 124 60"
							class="stroke-lime-500"
							stroke-width="2.5"
							fill="none"
							stroke-linecap="round"
						/>
						<!-- The rule card. -->
						<rect
							x="126"
							y="40"
							width="44"
							height="40"
							rx="5"
							class="fill-lime-500/15 stroke-lime-500"
							stroke-width="2"
						/>
						<rect x="134" y="50" width="22" height="3.5" rx="1.75" class="fill-lime-500" />
						<rect x="134" y="58" width="28" height="3.5" rx="1.75" class="fill-lime-500/70" />
						<rect x="134" y="66" width="16" height="3.5" rx="1.75" class="fill-lime-500/70" />
						<!-- The gate the rule becomes. -->
						<path
							d="M170 60 L 190 60"
							class="stroke-lime-500"
							stroke-width="2.5"
							stroke-linecap="round"
						/>
						<line
							x1="190"
							y1="14"
							x2="190"
							y2="106"
							class="stroke-lime-500"
							stroke-width="3"
							stroke-linecap="round"
						/>
						<!-- The docs passing through. -->
						{#each gateLines as l, i (i)}
							<rect
								x="180"
								y={l.y - 2.5}
								width={l.caught ? 10 : l.w + 10}
								height="5"
								rx="2.5"
								class="fill-foreground/20"
							/>
							{#if l.caught}
								<circle cx="198" cy={l.y} r="4.5" class="fill-rose-400" />
							{/if}
						{/each}
					</svg>
				</div>
			{:else if motif === 'savings'}
				<div class="flex min-h-0 flex-1 gap-3 px-4 py-3">
					<div class="relative min-w-0 flex-1">
						<svg
							viewBox="0 0 100 100"
							preserveAspectRatio="none"
							class="absolute inset-0 h-full w-full"
							role="presentation"
							aria-hidden="true"
						>
							<polygon points="0,100 100,80.5 100,100" fill="rgb(132 204 22)" opacity="0.15" />
							{#each savings as s (s.label)}
								<line
									x1="0"
									y1="100"
									x2="100"
									y2={s.y}
									stroke={s.line}
									stroke-width="2"
									vector-effect="non-scaling-stroke"
								/>
							{/each}
						</svg>
					</div>
					<div class="relative w-20 shrink-0 font-mono text-[10px]">
						{#each savings as s (s.label)}
							<span
								class="absolute right-0 -translate-y-1/2 whitespace-nowrap {s.cls}"
								style="top: {4 + s.y * 0.92}%">{s.label}</span
							>
						{/each}
					</div>
				</div>
			{:else if rows.length > 0}
				<div class="flex min-h-0 flex-1 flex-col justify-evenly gap-1.5 px-4 py-3">
					{#each rows as row, i (i)}
						{@const filled = Math.round(row.frac * SEGS)}
						<div class="flex items-center gap-3">
							<div class="flex min-w-0 flex-1 gap-[3px]">
								{#each segs as s (s)}
									<span
										class="h-2 min-w-0 flex-1 rounded-[2px] sm:h-2.5 {s < filled
											? tone(row)
											: 'bg-foreground/10'}"
									></span>
								{/each}
							</div>
							<span
								class="w-12 shrink-0 text-right font-mono text-xs tabular-nums {row.min
									? 'font-semibold text-lime-500'
									: 'text-foreground/80'}"
							>
								{row.count}
							</span>
						</div>
					{/each}
				</div>
			{:else}
				<div class="flex min-h-0 flex-1 flex-col justify-evenly gap-1.5 px-4 py-3">
					{#each prose as line, i (i)}
						<div class="flex items-center gap-1.5">
							{#each line as word, w (w)}
								<span
									class="h-2 shrink rounded-[2px] {word.mark === 'rose'
										? 'bg-rose-400/80'
										: word.mark === 'lime'
											? 'bg-lime-500/90'
											: 'bg-foreground/15'}"
									style="width: {word.w}px"
								></span>
							{/each}
						</div>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
</div>
