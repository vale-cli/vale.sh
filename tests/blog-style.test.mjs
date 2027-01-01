import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

// The Blog style needs a Vale binary; without one there is nothing to run.
let vale = true;
try {
	execFileSync('vale', ['-v']);
} catch {
	vale = false;
}

const checks = (file) => {
	const out = execFileSync(
		'vale',
		['--config=tests/data/blog/.vale.ini', '--output=JSON', '--no-exit', `tests/data/blog/${file}`],
		{ encoding: 'utf8' }
	);
	// A synced package can add its own rules to every Markdown file (ValeCLI's
	// .vale-config does), so only the Blog style's alerts count here.
	return Object.values(JSON.parse(out || '{}'))
		.flat()
		.filter((a) => a.Check.startsWith('Blog.'))
		.map((a) => `${a.Line}:${a.Check}`);
};

// A measure describes a whole post; on a page of excerpts it means nothing.
const MEASURES = /Blog\.(Ease|SentenceLength|ParagraphLength|LongWords)$/;
const habits = (file) => checks(file).filter((c) => !MEASURES.test(c));

test('the Medium posts are in the voice', { skip: !vale }, () => {
	assert.deepEqual(habits('voice.md'), []);
});

test('each rule reports what is out of it', { skip: !vale }, () => {
	assert.deepEqual(habits('off.md'), [
		'3:Blog.Versions',
		'3:Blog.Address',
		'5:Blog.Clipped',
		'7:Blog.Contractions',
		'9:Blog.Openers',
		'11:Blog.NotTail',
		'13:Blog.OxfordComma'
	]);
});

// `vale sync` writes the packages; a checkout that hasn't run it has none.
const synced = ['ai-tells', 'AiTells', 'Modelese'].every((s) => existsSync(`.github/styles/${s}`));

test(
	'the corpus is inside its own measures, and no package rule reports it',
	{
		skip: !vale || !synced
	},
	() => {
		const out = execFileSync(
			'vale',
			['--no-global', '--output=JSON', '--no-exit', '.claude/skills/voice/corpus'],
			{ encoding: 'utf8' }
		);
		const checks = Object.values(JSON.parse(out || '{}'))
			.flat()
			.map((a) => a.Check)
			.filter((c) => /^(ai-tells|AiTells|Modelese)\./.test(c) || MEASURES.test(c));
		assert.deepEqual([...new Set(checks)].sort(), []);
	}
);

test('a post far from the voice is told which way', { skip: !vale }, () => {
	const out = execFileSync(
		'vale',
		['--config=tests/data/blog/.vale.ini', '--output=line', '--no-exit', 'tests/data/blog/off.md'],
		{ encoding: 'utf8' }
	);
	assert.match(
		out,
		/Blog\.Ease:Reading ease is [\d.]+, and the voice runs from [\d.]+ to [\d.]+\./
	);
	assert.match(out, /Blog\.SentenceLength:Sentences average [\d.]+ words/);
});
