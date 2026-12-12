import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { parse } from 'yaml';
import {
	COUNTED,
	HABITS,
	MEASURES,
	archive,
	asidesOf,
	brief,
	differences,
	evidence,
	usage,
	excerpt,
	heldOut,
	keepCeilings,
	keepFloors,
	keepRule,
	measureRule,
	opposed,
	portrait,
	probeConfig,
	probeFiles,
	ranges,
	rates,
	read,
	styleConfig,
	styleFiles,
	styleName,
	unquoted,
	verdict,
	withKeeps
} from '../../src/lib/tools/voice.ts';
import { example, exampleContrast } from '../../src/lib/tools/voice-example.ts';
import { AI_DRAFT } from '../../src/lib/tools/voice-contrast.ts';
import { samples } from '../../src/lib/tools/voice-samples.ts';
import { AGENT_TOOLS_REF } from '../../script/agent-tools-ref.mjs';

// The engine holds a timer open for as long as it lives; see worker.test.mjs.
after(() => setImmediate(() => process.exit()));

const DIR = 'src/lib/tools/voice';
const habits = readdirSync(DIR)
	.filter((f) => f.endsWith('.yml'))
	.map((f) => ({ name: f.replace(/\.yml$/, ''), yaml: readFileSync(`${DIR}/${f}`, 'utf8') }));

const piece = (ease, sentence, paragraph, long, words = 500, found = {}) => ({
	words,
	ease,
	sentence,
	paragraph,
	long,
	habits: found
});

const alert = (Check, Message) => ({
	Check,
	Message,
	Line: 1,
	Span: [1, 1],
	Match: '',
	Severity: 'suggestion'
});

test('the rules are agent-tools’ own, at the pinned commit', () => {
	// Edit them in vale-cli/agent-tools and run `make voice`, never here.
	const source = JSON.parse(readFileSync(`${DIR}/source.json`, 'utf8'));
	assert.equal(source.ref, AGENT_TOOLS_REF, 'the pin moved: run `make voice`');
	const sha = (text) => createHash('sha256').update(text).digest('hex');
	const hashes = Object.fromEntries([
		...habits.map((h) => [`${h.name}.yml`, sha(h.yaml)]),
		['habits.json', sha(readFileSync(`${DIR}/habits.json`, 'utf8'))]
	]);
	assert.deepEqual(hashes, source.files, 'a file differs from agent-tools: run `make voice`');
});

test('every candidate rule has a label, and every label a rule', () => {
	assert.deepEqual(habits.map((h) => h.name).sort(), Object.keys(HABITS).sort());
});

test('read takes the measures from the probes and counts the habits', () => {
	const out = read([
		alert('Probe.Words', '487.00'),
		alert('Probe.Ease', '60.20'),
		alert('Probe.SentenceLength', '18.00'),
		alert('Probe.ParagraphLength', '1.40'),
		alert('Probe.LongWords', '19.30'),
		alert('Probe.You', ''),
		alert('Probe.You', ''),
		alert('Probe.Semicolon', ''),
		alert('Probe.RateYou', '4.10')
	]);
	assert.deepEqual(out, {
		words: 487,
		ease: 60.2,
		sentence: 18,
		paragraph: 1.4,
		long: 19.3,
		habits: { You: 2, Semicolon: 1 },
		counted: { You: 4.1 }
	});
});

test('read gives nothing for a piece Vale found no prose in', () => {
	assert.equal(read([]), null);
	assert.equal(read([alert('Probe.Words', '0.00')]), null);
});

test('a range is the mean, plus and minus two sample standard deviations', () => {
	// Sentence lengths 16, 20, 24: mean 20, SD 4, so 12 to 28.
	const out = ranges([piece(50, 16, 2, 20), piece(50, 20, 2, 20), piece(50, 24, 2, 20)]);
	assert.deepEqual(out.sentence, { min: 12, max: 28 });
	// And one and a half of them when asked.
	const tight = ranges([piece(50, 16, 2, 20), piece(50, 20, 2, 20), piece(50, 24, 2, 20)], 1.5);
	assert.deepEqual(tight.sentence, { min: 14, max: 26 });
});

test('a range is never narrower than a tenth of its mean on each side', () => {
	const out = ranges([piece(50, 20, 2, 20), piece(50, 20, 2, 20), piece(50, 20, 2, 20)]);
	assert.deepEqual(out.ease, { min: 45, max: 55 });
	assert.deepEqual(out.paragraph, { min: 1.8, max: 2.2 });
});

test('held out, a piece far from the others is named with its measure', () => {
	const out = heldOut([
		piece(50, 18, 2, 20),
		piece(52, 19, 2, 21),
		piece(51, 20, 2, 20),
		piece(50, 40, 2, 20)
	]);
	assert.deepEqual(out, [[], [], [], ['sentence']]);
});

test('rates are per 1,000 words across every piece', () => {
	const out = rates([
		piece(50, 18, 2, 20, 600, { You: 9, Semicolon: 1 }),
		piece(50, 18, 2, 20, 400, { You: 3 })
	]);
	assert.deepEqual(out, { You: 12, Semicolon: 1 });
});

test('a verdict needs the habit to set the two apart', () => {
	assert.equal(verdict(0, 1.3).kind, 'ban');
	assert.equal(verdict(10.8, 0.7).kind, 'require');
	assert.equal(verdict(2.5, 0).kind, 'require');
	assert.equal(verdict(0.4, 2.1).kind, 'consider');
	assert.equal(verdict(0, 0.2), null);
	assert.equal(verdict(3, 2), null);
});

test('a required habit bans its opposite, and only a habit with one', () => {
	const out = opposed({
		Uncontracted: verdict(43.8, 0),
		Contracted: null,
		SerialComma: verdict(0.4, 2.1),
		NoSerialComma: verdict(3, 2),
		Latin: null
	});
	assert.equal(out.Contracted.kind, 'ban');
	assert.equal(out.Uncontracted.kind, 'require');
	assert.equal(out.SerialComma.kind, 'consider');
	assert.equal(out.NoSerialComma, null);
	assert.equal(out.Latin, null);

	// Numbers have a side too.
	const numbers = opposed({ Spelled: verdict(4, 0), Numeral: null });
	assert.equal(numbers.Numeral.kind, 'ban');

	// A habit's own verdict stands over its opposite's.
	const both = opposed({ SerialComma: verdict(5, 0), NoSerialComma: verdict(4, 0) });
	assert.equal(both.SerialComma.kind, 'require');
	assert.equal(both.NoSerialComma.kind, 'require');
});

test('an excerpt cuts at a word and stays on the match’s line', () => {
	const text =
		'First line.\nThe parser reads the whole file once, and then it keeps a list.\nLast.';
	const from = text.indexOf('keeps');
	const out = excerpt(text, from, from + 5, 20);
	assert.equal(out.match, 'keeps');
	assert.equal(out.before, '…once, and then it ');
	assert.equal(out.after, ' a list.');
	assert.ok(!out.after.includes('Last'));
});

test('evidence keeps a few matches of each habit and none of the measures', () => {
	const text = 'So it ran. So it ran again. So it ran a third time. So it stopped.\n';
	const opener = (col) => ({ ...alert('Probe.StartsSo', ''), Span: [col, col + 1] });
	const found = evidence(text, [
		alert('Probe.Words', '17.00'),
		opener(1),
		opener(12),
		opener(29),
		opener(53)
	]);
	assert.deepEqual(Object.keys(found), ['StartsSo']);
	assert.equal(found.StartsSo.length, 3);
	assert.equal(found.StartsSo[0].match, 'So');
});

test('a portrait says the measures, and the habits only when they are clear', () => {
	const pieces = [
		piece(65, 12, 1.5, 20, 500, { You: 10, Contracted: 6 }),
		piece(63, 13, 1.5, 20, 500, { You: 10, Contracted: 6 })
	];
	assert.deepEqual(portrait(pieces, rates(pieces)), [
		'Short sentences of about 13 words',
		'easy to read',
		'paragraphs of a sentence or two',
		'talks to “you”',
		'uses contractions'
	]);
	const plain = [piece(40, 25, 5, 30), piece(40, 25, 5, 30)];
	assert.deepEqual(portrait(plain, rates(plain)), [
		'Long sentences of about 25 words',
		'dense',
		'long paragraphs'
	]);
});

test('differences put a measure out of range first, then the clearest habits', () => {
	const mine = [piece(60, 16, 2, 20), piece(60, 20, 2, 20), piece(60, 24, 2, 20)];
	const range = ranges(mine);
	const other = piece(60, 40, 2, 20);
	const out = differences(
		mine,
		range,
		other,
		{ You: 20 },
		{ Semicolon: 5 },
		{
			You: verdict(20, 0),
			Semicolon: verdict(0, 5),
			Latin: verdict(0.4, 2.1)
		}
	);
	assert.deepEqual(
		out.map((d) => d.label),
		['Words per sentence', '“You” and “your”', 'Semicolons']
	);
	assert.equal(out[0].mine, 20);
	assert.equal(out[0].theirs, 40);
});

test('a habit is kept when four in five pieces have it, at its 20th-percentile rate where it turns up', () => {
	const of = (rates) => rates.map((x) => ({ ...piece(50, 18, 2, 20), counted: { Semicolon: x } }));
	// jdkato.io/stories: nine of eleven posts have a semicolon.
	const blog = of([0, 2.3, 0, 4.9, 8.9, 2.4, 2.3, 0.9, 1.1, 1, 6.7]);
	assert.equal(keepFloors(blog).Semicolon, 1.1);
	// Seven of eleven is too few, however high the rest run.
	const patchy = of([0, 0.9, 15.8, 4.9, 3, 14.8, 0, 0, 0, 1, 20]);
	assert.equal(keepFloors(patchy).Semicolon, 0);
	// A habit in every piece keeps the low end of the writer's own rates.
	assert.equal(keepFloors(of([8, 10, 12, 9, 11])).Semicolon, 8.8);
	// The settings: seven of eleven passes three in five, and the typical rate is the median.
	assert.equal(keepFloors(patchy, 0.6).Semicolon, 1.4);
	assert.equal(keepFloors(blog, 0.8, 0.5).Semicolon, 2.3);
	assert.equal(keepFloors(blog, 1).Semicolon, 0);
});

test("a habit kept from the pieces is the writer's whatever the other writing does", () => {
	// jdkato.io/stories: em dashes in nine of eleven posts, and the AI draft has them too.
	const out = withKeeps(
		{ EmDash: null, Contracted: verdict(6.2, 20), Emoji: verdict(0, 7), You: verdict(20, 0) },
		{ EmDash: 7.6, Contracted: 1.9, Emoji: 0, You: 1.9, Semicolon: 0 }
	);
	assert.equal(out.EmDash.kind, 'require');
	assert.equal(out.Contracted.kind, 'require');
	assert.equal(out.Emoji.kind, 'ban');
	assert.equal(out.You.says, verdict(20, 0).says);
	assert.equal(out.Semicolon, undefined);
});

test('a kept habit asks only a draft long enough to expect two', () => {
	const rule = parse(keepRule({ name: 'Semicolon', min: 4, max: 9 }));
	assert.equal(rule.extends, 'metric');
	assert.equal(rule.formula, 'round(10000 * semicolons / words) / 10');
	assert.equal(rule.condition, '< 4.0 && words >= 500 || result > 9.0 && words >= 500');
	assert.match(
		rule.message,
		/has %s semicolons per 1,000 words, and your writing has 4\.0 to 9\.0/
	);
});

test("a kept habit tops out at the writer's highest rate", () => {
	const of = (rates) => rates.map((x) => ({ ...piece(50, 18, 2, 20), counted: { Contracted: x } }));
	// jdkato.io/stories: contractions in eight of eleven posts.
	const blog = of([6.6, 12.8, 2.3, 0, 20.7, 0, 1.1, 6.6, 0, 15.2, 1.7]);
	assert.equal(keepCeilings(blog, 0.6).Contracted, 20.7);
	assert.equal(keepCeilings(blog).Contracted, 0);
});

test('a pronoun habit is never kept, since its rate follows the subject', () => {
	const every = [5, 6, 7, 8, 9].map((x) => ({
		...piece(50, 18, 2, 20),
		counted: { FirstPerson: x, We: x, You: x, EmDash: x }
	}));
	const floors = keepFloors(every);
	assert.equal(floors.EmDash, 5.8);
	for (const name of ['FirstPerson', 'We', 'You']) {
		assert.equal(floors[name], undefined);
		assert.equal(keepCeilings(every)[name], undefined);
	}
});

test('a piece leaves out the lines it quotes', () => {
	const text =
		'The rule reads:\n\n> The traffic; the surface;\n>\n> the weather.\n\nMine — and only mine.\n';
	assert.equal(unquoted(text), 'The rule reads:\n\n\nMine — and only mine.\n');
});

test("a kept habit's example comes from prose, not a heading", () => {
	const heading = { before: '## Science moved first', match: ';', after: ' GitHub moved more' };
	const prose = {
		before: 'having due regard to all of the following: the traffic',
		match: ';',
		after: ' the surface and width of the highway; the hazard at intersections'
	};
	const title = { before: 'Pay me to send you less', match: '!', after: '' };
	assert.equal(usage([title, prose]), prose);
	assert.equal(usage([heading, prose]), prose);
	assert.equal(usage([heading]), undefined);
	assert.equal(usage(), undefined);
});

test('a kept habit quotes the writer using it, escaped for the message', () => {
	const example = { before: '…a 50% "rule" ', match: '—', after: ' the same\none…' };
	const rule = parse(keepRule({ name: 'EmDash', min: 4, max: 9, example }));
	assert.equal(
		rule.message,
		'This draft has %s em dashes per 1,000 words, and your writing has 4.0 to 9.0, as in “…a 50%% "rule" — the same one…”.'
	);
});

test("a brief says how the voice reads, with the writer's own sentences", () => {
	const readings = [piece(60, 16, 3, 18), piece(64, 18, 3, 20), piece(62, 17, 3, 19)];
	const prose = {
		before: 'The instrument is the same one ',
		match: '—',
		after: ' the 176 flagged words from a style package for Vale — and it reads the same'
	};
	const text = brief(
		'House',
		readings,
		ranges(readings),
		{ You: 8 },
		[{ name: 'Emoji', yaml: '' }],
		[{ name: 'EmDash', min: 4, max: 9 }],
		{ EmDash: [{ before: '## A title ', match: '—', after: ' short' }, prose] }
	);
	assert.match(text, /^# House\n\nWrite in this voice: mid-length sentences of about 17 words/);
	assert.match(text, /\*\*Words per sentence\*\* — about 17 \(words\)\. Keep a draft between/);
	assert.match(
		text,
		/\*\*Em dashes\*\* — 4\.0 to 9\.0 per 1,000 words\.\n  - “The instrument is the same one — the 176/
	);
	assert.doesNotMatch(text, /A title/);
	assert.match(text, /## Habits to leave out\n\n- \*\*Emoji/);
	assert.doesNotMatch(text, /## Asides/);
});

test('asides go in the brief with examples, never in a rule', () => {
	const of = (x) => ({
		...piece(60, 16, 3, 18),
		counted: { Parenthetical: x, Question: 0, EmDash: 5 }
	});
	const readings = [of(4), of(6), of(0), of(8), of(5)];
	assert.equal(keepFloors(readings, 0.6).Parenthetical, undefined);
	assert.deepEqual(asidesOf(readings, 0.6), ['Parenthetical']);
	assert.deepEqual(asidesOf(readings, 1), []);
	const aside = {
		before: 'I tried to avoid using LLMs ',
		match: '(though I will not get into that)',
		after: ', but I really had no idea how to figure out what the battery was'
	};
	const text = brief(
		'House',
		readings,
		ranges(readings),
		{ Parenthetical: 4.6 },
		[],
		[],
		{ Parenthetical: [aside] },
		['Parenthetical']
	);
	assert.match(
		text,
		/## Asides\n\n.*write them in as you draft.*\n\n- \*\*Parentheses\*\*, about one every 220 words\.\n  - “I tried to avoid/
	);
	assert.doesNotMatch(text, /Parentheses\*\* — /);
});

test('a style name is letters and digits, and never the probe’s', () => {
	assert.equal(styleName('My House!'), 'MyHouse');
	assert.equal(styleName('2fast'), 'House');
	assert.equal(styleName('Probe'), 'House');
	assert.equal(styleName(''), 'House');
});

test('a measure rule holds both ends of its range, written as floats', () => {
	const rule = parse(measureRule(MEASURES[1], { min: 14, max: 25.8 }));
	assert.equal(rule.extends, 'metric');
	assert.equal(rule.formula, 'round(10 * words / sentences) / 10');
	assert.equal(rule.condition, '> 25.8 || round(10 * words / sentences) / 10 < 14.0');
	assert.match(rule.message, /runs from 14\.0 to 25\.8/);
});

test('a built style has the four measures and the banned habits, under its name', () => {
	const range = ranges([piece(50, 16, 2, 20), piece(50, 20, 2, 20), piece(50, 24, 2, 20)]);
	const files = styleFiles(
		'House',
		range,
		habits.filter((h) => h.name === 'StartsSo')
	);
	assert.deepEqual(Object.keys(files).sort(), [
		'House/Ease.yml',
		'House/LongWords.yml',
		'House/ParagraphLength.yml',
		'House/SentenceLength.yml',
		'House/StartsSo.yml'
	]);
	assert.match(files['House/StartsSo.yml'], /absent: House\.StartsSo/);
	const kept = styleFiles('House', range, [], [{ name: 'You', min: 6, max: 12 }]);
	assert.match(kept['House/You.yml'], /second_person/);
	for (const text of Object.values(files)) assert.ok(parse(text).extends);
	assert.match(styleConfig('House'), /BasedOnStyles = House/);
});

/*
	The rest runs the worker against the staged engine, as worker.test.mjs
	does: the probes and the built style are only worth something if Vale
	reads them.
*/
const staged = existsSync('static/wasm/vale-tools.wasm');

test(
	'Vale measures a piece, runs each habit’s own cases, and holds a draft to the style',
	{
		skip: !staged
	},
	async () => {
		const require = createRequire(import.meta.url);
		const zips = new Map();
		let got;
		let last;
		globalThis.self = globalThis;
		globalThis.importScripts = (url) => require(`${process.cwd()}/static${url}`);
		globalThis.postMessage = (data) => {
			last = data;
			got?.();
		};
		const realFetch = globalThis.fetch;
		globalThis.fetch = async (url) =>
			new Response(zips.has(url) ? zips.get(url) : readFileSync(`static${url}`));

		let ids = 0;
		const lint = async (text, config, url, prefix) => {
			const reply = new Promise((r) => (got = r));
			globalThis.onmessage({
				data: { id: ++ids, text, format: 'md', config, packages: [{ url, prefix }] }
			});
			await reply;
			assert.equal(last.error, undefined, last.error);
			return last.alerts;
		};

		try {
			require(`${process.cwd()}/static/workers/vale.js`);
			zips.set('blob:probe', archive(probeFiles(habits)));
			const probe = (text) => lint(text, probeConfig('/probe'), 'blob:probe', '/probe');

			// 29 words, 3 sentences, 2 paragraphs.
			const text =
				'The parser reads the file once. It keeps a list of every block that you write.\n\nSo the second pass is fast; it only has to check the list.\n';
			const reading = read(await probe(text));
			assert.equal(reading.words, 29);
			assert.equal(reading.sentence, 9.7);
			assert.equal(reading.paragraph, 1.5);
			assert.deepEqual(reading.habits, { You: 1, StartsSo: 1, Semicolon: 1 });
			// Every counted habit is a count this engine has.
			assert.deepEqual(Object.keys(reading.counted).sort(), [...COUNTED].sort());
			assert.equal(reading.counted.Semicolon, 34.5);

			// A sentence broken across lines is still one sentence.
			const wrapped = read(
				await probe('The parser keeps a list of every block in the\nfile it has read.\n')
			);
			assert.equal(wrapped.habits.Clipped, undefined);

			// The example the page shows unasked is what Vale reads in the samples.
			for (const [i, sample] of samples.entries()) {
				assert.equal(example[i].name, sample.name);
				assert.deepEqual(read(await probe(sample.text)), example[i].reading, sample.name);
			}
			assert.deepEqual(read(await probe(AI_DRAFT)), exampleContrast, 'the AI draft');

			// Each candidate's own cases, as the rule states them.
			for (const habit of habits) {
				for (const t of parse(habit.yaml).tests) {
					const found = (await probe(`${t.input}\n`)).filter(
						(a) => a.Check === `Probe.${habit.name}`
					);
					if (t.absent) assert.equal(found.length, 0, `${habit.name}: ${t.name}`);
					else assert.ok(found.length > 0, `${habit.name}: ${t.name}`);
				}
			}

			// A style built from three pieces reports a draft outside them.
			const range = ranges([
				{ ...reading, sentence: 16 },
				{ ...reading, sentence: 20 },
				{ ...reading, sentence: 24 }
			]);
			zips.set(
				'blob:style',
				archive(
					styleFiles(
						'House',
						range,
						habits.filter((h) => h.name === 'StartsSo')
					)
				)
			);
			const alerts = await lint(text, styleConfig('House', '/style'), 'blob:style', '/style');
			const length = alerts.find((a) => a.Check === 'House.SentenceLength');
			assert.match(
				length.Message,
				/^Sentences average 9\.70? words, and the voice runs from 12\.0/
			);
			assert.ok(alerts.some((a) => a.Check === 'House.StartsSo'));

			// A kept habit reports a long draft without it, and leaves a short one alone.
			zips.set(
				'blob:keep',
				archive(styleFiles('House', range, [], [{ name: 'Semicolon', min: 10, max: 20 }]))
			);
			const keep = (t) => lint(t, styleConfig('House', '/keep'), 'blob:keep', '/keep');
			const long = 'The parser reads the file once and keeps a list of every block. '.repeat(20);
			const kept = (await keep(long)).filter((a) => a.Check === 'House.Semicolon');
			assert.equal(kept.length, 1);
			assert.match(kept[0].Message, /^This draft has 0\.00? semicolons per 1,000 words/);
			assert.equal(
				(await keep('The parser reads the file once.')).filter((a) => a.Check === 'House.Semicolon')
					.length,
				0
			);
			assert.ok(!alerts.some((a) => a.Check === 'House.Semicolon'));
			// And one that leans on it too hard.
			const heavy = 'The parser reads the file; it keeps a list of every block. '.repeat(20);
			const over = (await keep(heavy)).filter((a) => a.Check === 'House.Semicolon');
			assert.equal(over.length, 1);
			assert.match(over[0].Message, /^This draft has 83\.3/);
		} finally {
			globalThis.fetch = realFetch;
		}
	}
);
