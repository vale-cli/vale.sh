/*
 * Vale, for the pages under /tools, off the main thread.
 *
 * A classic worker, served as written: Go's loader is a classic script, and
 * importScripts is how a worker runs one. The engine and the packages are
 * staged by script/wasm.mjs; see src/lib/tools/vale.ts for the other end.
 *
 *   in   { id, text, format, config, packages: [{ url, prefix }] }
 *   out  { id, alerts } or { id, error }
 *
 * The explorer's audit page sends a style in place of text; see
 * src/lib/tools/audit.ts.
 *
 *   in   { id, audit: { packages, zips: [Uint8Array], files: [{ path, text }], checks,
 *                       sample: { text, format }, baseline: { packages, zips, files } } }
 *   out  { id, audit } or { id, error }
 */

/* global Go, ValeLint, ValeAddPackage, ValeAddFile, ValeAudit, ValeCompare, ValeResetFS */

// A worker's own scope, or the port a page gives the script when it runs the
// engine on its own thread: WebKit gives a worker too little stack for it.
const port = self.valePort ?? self;

let engine;
const added = new Set();

function start() {
	engine ??= (async () => {
		// A page has loaded Go's shim already.
		if (typeof importScripts === 'function') importScripts('/wasm/wasm_exec.js');
		const go = new Go();

		const get = async () => {
			const res = await fetch('/wasm/vale-tools.wasm');
			if (!res.ok) throw new Error(`the engine is unavailable (${res.status})`);
			return res;
		};

		// The engine is tens of megabytes, and a phone ends a page that holds
		// too much: it is compiled as it arrives, with no copy kept beside it.
		const res = await get();
		let instance;
		try {
			({ instance } = await WebAssembly.instantiateStreaming(res, go.importObject));
		} catch {
			// A server that doesn't send application/wasm can't be streamed, and
			// the attempt used the response up.
			const bytes = await (await get()).arrayBuffer();
			({ instance } = await WebAssembly.instantiate(bytes, go.importObject));
		}

		// Never settles while the engine is healthy: the module stays resident
		// and installs its functions. If it does settle, the engine stopped, and
		// why it stopped is the only useful thing to say.
		let stopped;
		go.run(instance).then(
			() => (stopped = 'the engine stopped as it started'),
			(err) => (stopped = `the engine failed as it started: ${err?.message ?? err}`)
		);

		// A phone can take far longer than a laptop to get here, and timers in
		// a busy worker fire late, so the deadline is wall-clock time, not a
		// count of polls.
		const began = performance.now();
		while (typeof self.ValeLint !== 'function') {
			if (stopped) throw new Error(stopped);
			if (performance.now() - began > 120_000) {
				throw new Error('the engine did not start within two minutes');
			}
			await new Promise((r) => setTimeout(r, 25));
		}
	})().catch((err) => {
		// Let the next message try again: a dropped connection isn't permanent.
		engine = undefined;
		throw err;
	});
	return engine;
}

async function add(pkg) {
	if (added.has(pkg.url)) return;
	const res = await fetch(pkg.url);
	if (!res.ok) throw new Error(`${pkg.url} is unavailable (${res.status})`);
	const out = ValeAddPackage(pkg.prefix, new Uint8Array(await res.arrayBuffer()));
	if (out.error) throw new Error(out.error);
	added.add(pkg.url);
}

// The engine leaves out the English part-of-speech model, which few rules
// use. One that does says so, and the model is fetched then.
const MODEL = '/wasm/models/en.zip';
const NO_MODEL = /no English model/;
let model;
const modeled = new Set();

/** Puts the model on the StylesPath at `root`. */
async function addModel(root) {
	if (modeled.has(root)) return false;
	model ??= fetch(MODEL).then(async (res) => {
		if (!res.ok) throw new Error(`${MODEL} is unavailable (${res.status})`);
		return new Uint8Array(await res.arrayBuffer());
	});
	model.catch(() => (model = undefined));
	const out = ValeAddPackage(root, await model);
	if (out.error) throw new Error(out.error);
	modeled.add(root);
	return true;
}

/** Runs `call`, and once more with the model when it asks for it. */
async function modeling(root, call) {
	const out = call();
	if (out.error && NO_MODEL.test(out.error) && (await addModel(root))) return call();
	return out;
}

/** The StylesPath a configuration names. */
const stylesPath = (config) => /^\s*StylesPath\s*=\s*(.+?)\s*$/m.exec(config)?.[1] ?? '/styles';

// Where a style under audit is unpacked, apart from what a lint has added.
const ROOT = '/audit';

const BASELINE = '/baseline';

/** Puts a style's archives and files under `root`. */
async function unpack(style, root) {
	for (const url of style.packages ?? []) await add({ url, prefix: root });
	for (const zip of style.zips ?? []) {
		const out = ValeAddPackage(root, zip);
		if (out.error) throw new Error(out.error);
	}
	for (const file of style.files ?? []) ValeAddFile(`${root}/${file.path}`, file.text);
}

/** Audits a style: the engine reads everything it holds, so it is emptied first. */
async function audit(spec) {
	if (typeof self.ValeAudit !== 'function') {
		throw new Error('this build of the engine cannot audit a style');
	}
	ValeResetFS();
	added.clear();
	modeled.clear();
	await unpack(spec, ROOT);

	const out = await modeling(ROOT, () =>
		ValeAudit(spec.checks ?? [], ROOT, spec.sample?.text ?? '', spec.sample?.format ?? 'md')
	);
	if (out.error) throw new Error(out.error);
	const result = JSON.parse(out.result);

	// An earlier copy of the style, timed over the same sample.
	if (spec.baseline && spec.sample?.text) {
		if (typeof self.ValeCompare !== 'function') {
			throw new Error('this build of the engine cannot compare two styles');
		}
		added.clear();
		await unpack(spec.baseline, BASELINE);
		const compared = await modeling(BASELINE, () =>
			ValeCompare(BASELINE, ROOT, spec.sample.text, spec.sample.format ?? 'md')
		);
		if (compared.error) throw new Error(compared.error);
		result.compared = JSON.parse(compared.result);
	}
	return result;
}

port.onmessage = async (event) => {
	const { id, text, format, config, packages } = event.data;
	try {
		await start();
		if (event.data.audit) {
			port.postMessage({ id, audit: await audit(event.data.audit) });
			return;
		}
		for (const pkg of packages) await add(pkg);

		const out = await modeling(stylesPath(config), () => ValeLint(text, format, config));
		if (out.error) throw new Error(out.error);

		port.postMessage({ id, alerts: Object.values(JSON.parse(out.result)).flat() });
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		// Vale colors its errors for a terminal; a page shows the text.
		// eslint-disable-next-line no-control-regex
		port.postMessage({ id, error: message.replace(/\x1b\[[0-9;]*m/g, '').trim() });
	}
};
