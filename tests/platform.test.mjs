import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// The script itself, from app.html, so the test can't drift from the page.
const source = readFileSync('src/app.html', 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];

const detect = (navigator) => {
	const document = { documentElement: { dataset: {} } };
	new Function('navigator', 'document', source)(navigator, document);
	return document.documentElement.dataset.os;
};

const ua = (platform, userAgent, hint) => ({
	platform,
	userAgent,
	...(hint && { userAgentData: { platform: hint } })
});

test('desktop platforms', () => {
	assert.equal(detect(ua('MacIntel', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)')), 'mac');
	assert.equal(detect(ua('Win32', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)')), 'windows');
	assert.equal(detect(ua('Linux x86_64', 'Mozilla/5.0 (X11; Linux x86_64)')), 'linux');
});

test('the platform hint wins where the browser gives one', () => {
	assert.equal(detect(ua('', '', 'Windows')), 'windows');
	assert.equal(detect(ua('', '', 'macOS')), 'mac');
	assert.equal(detect(ua('', '', 'Linux')), 'linux');
});

test('phones and ChromeOS keep the default', () => {
	assert.equal(detect(ua('Linux armv81', 'Mozilla/5.0 (Linux; Android 14; Pixel 8)')), undefined);
	assert.equal(detect(ua('Linux armv81', 'Mozilla/5.0 (Linux; Android 14)', 'Android')), undefined);
	assert.equal(
		detect(ua('iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')),
		undefined
	);
	assert.equal(detect(ua('Linux x86_64', 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0)')), undefined);
	assert.equal(detect(ua('', '', 'Chrome OS')), undefined);
});

test('a browser that says nothing keeps the default', () => {
	assert.equal(detect(ua('', '')), undefined);
	assert.equal(detect(undefined), undefined);
});
