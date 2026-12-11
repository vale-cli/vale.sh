// The visitor's OS. The script in app.html puts it on <html data-os> before
// first paint, so the `os-*` classes in app.css pick a variant with no
// flicker; `platform.os` is the same value for code, set once hydrated.
export type Os = 'mac' | 'windows' | 'linux';

export const oses: Os[] = ['mac', 'windows', 'linux'];

// From the installation docs: Homebrew, Chocolatey, and Snap, which works on
// any distribution.
export const installs: Record<Os, { name: string; command: string }> = {
	mac: { name: 'macOS', command: 'brew install vale' },
	windows: { name: 'Windows', command: 'choco install vale' },
	linux: { name: 'Linux', command: 'sudo snap install vale' }
};

// Undefined on a phone, ChromeOS, or a browser that won't say: those keep
// the macOS default.
export const platform = $state<{ os?: Os }>({});

export function readPlatform() {
	const os = document.documentElement.dataset.os as Os | undefined;
	platform.os = os && oses.includes(os) ? os : undefined;
}

/** The class that shows an element on one OS only, or `pin` to decide now. */
export function only(target: Os | 'unix', pin?: Os): string {
	if (!pin) return `os-${target}`;
	const match = target === 'unix' ? pin !== 'windows' : pin === target;
	return match ? '' : 'hidden';
}
