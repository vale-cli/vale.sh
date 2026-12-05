/**
 * The landing page's style guide explorer section, as +page.server.ts
 * builds it from $lib/server/guides.
 *
 * Kept out of $lib/server so the component can import the type without
 * pulling in server-only code.
 */
export type ExplorerBand = {
	guides: number;
	rules: number;
	/** Distinct terms the guides rule on. */
	terms: number;
	/** Word pairs two guides prefer in opposite directions. */
	opposed: number;
	/** The widest disagreement: each side's wording and the guides on it. */
	split: { write: string; guides: string[] }[];
};
