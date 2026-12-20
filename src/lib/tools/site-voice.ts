import type { RuleData } from './aitells';

/**
 * The Site style (.github/styles/Site/) as data for ./aitells, so a page can
 * run it in the browser. tests/tools/site-voice.test.mjs checks that each rule
 * here matches its YAML.
 *
 * Site.Parentheses is left out: it asks for at least one aside per page, which
 * means nothing for a sentence typed into a box.
 */
export const siteRules: RuleData[] = [
	{
		name: 'Colon',
		extends: 'existence',
		level: 'warning',
		message: 'Use a period or a plain sentence in place of the colon.',
		scope: 'text',
		nonword: true,
		tokens: ['(?<=[a-z]):(?= [A-Za-z])']
	},
	{
		name: 'Contractions',
		extends: 'substitution',
		level: 'warning',
		message: "Use '%s' instead of '%s'.",
		scope: 'text',
		ignorecase: true,
		swap: [
			['are not', "aren't"],
			['cannot', "can't"],
			['could not', "couldn't"],
			['did not', "didn't"],
			['do not', "don't"],
			['does not', "doesn't"],
			['has not', "hasn't"],
			['have not', "haven't"],
			['is not', "isn't"],
			['it is', "it's"],
			['should not', "shouldn't"],
			['that is', "that's"],
			['there is', "there's"],
			['was not', "wasn't"],
			['we are', "we're"],
			['we will', "we'll"],
			['what is', "what's"],
			['will not', "won't"],
			['would not', "wouldn't"],
			['you are', "you're"],
			['you will', "you'll"]
		]
	},
	{
		name: 'FirstPerson',
		extends: 'existence',
		level: 'warning',
		message: "Say it without '%s'.",
		scope: 'text',
		nonword: true,
		ignorecase: false,
		tokens: ['\\b(?:I|me|my|mine)\\b']
	}
];
