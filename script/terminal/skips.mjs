/**
 * The near misses: each place a note names that a pattern would have matched
 * and Vale didn't report. Spans are 1-based and inclusive, counted in code
 * points, as Vale's own are.
 *
 * @param {string} doc
 * @param {{ Check: string; Line: number; Span: [number, number] }[]} alerts
 * @param {Record<string, { skips: string[] }>} notes
 */
export function skipped(doc, alerts, notes) {
	const lines = doc.split('\n');
	const out = [];
	for (const [check, note] of Object.entries(notes)) {
		for (const text of note.skips) {
			const re = new RegExp(`\\b${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
			lines.forEach((line, i) => {
				for (const m of line.matchAll(re)) {
					const from = [...line.slice(0, m.index)].length + 1;
					const span = [from, from + [...m[0]].length - 1];
					const reported = alerts.some(
						(a) => a.Line === i + 1 && a.Span[0] <= span[1] && span[0] <= a.Span[1]
					);
					if (!reported) out.push({ check, line: i + 1, span, text: m[0] });
				}
			});
		}
	}
	return out.sort((a, b) => a.line - b.line || a.span[0] - b.span[0]);
}
