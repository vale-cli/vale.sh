/**
 * The landing page's adopter band, as $lib/server/adopter-band builds it.
 *
 * Kept out of $lib/server so the component can import the type without
 * pulling in server-only code.
 */
export type AdopterBand = {
	/** `receipt` names where to check. */
	marks: {
		name: string;
		url: string;
		context: string;
		avatar?: string;
		/** A wordmark, for the teams that have one checked in. */
		logo?: string;
		receipt: string;
		slug: string;
	}[];
	total: number;
};
