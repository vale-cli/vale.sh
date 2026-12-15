/**
 * What people have posted about Vale on X. The ones that say what Vale
 * caught, saved, or plugged into come first, and the first three are on the
 * landing page; all of them are on /posts.
 *
 * Each post is copied word for word. The links inside a post are left out,
 * because the card links to the post itself, and so are whole sentences
 * that aren't about Vale. `role` comes from the author's profile when they
 * posted it or later; leave it out when the profile doesn't say. The
 * profile picture is static/posts/<handle, lowercased>.jpg, 96px square.
 *
 * jdkato.io keeps its own copy for its home page, so add a new post there too.
 * docs/recognition-search.md in that repository has the search that found
 * these.
 */
export type Post = {
	text: string;
	name: string;
	handle: string;
	role?: string;
	/** YYYY-MM-DD, from the post. */
	date: string;
	url: string;
};

/** The author's profile picture, saved from X. */
export const avatar = (p: Post) => `/posts/${p.handle.toLowerCase()}.jpg`;

export const posts: Post[] = [
	{
		text: 'fwiw, in previous.job we integrated proselint styles into Vale, which was awesome because we could use both those tests, and customized tests we needed for our own style guide. HOURS of time regained.',
		name: 'esmerel',
		handle: 'esmerel',
		role: 'Technical writer',
		date: '2021-01-04',
		url: 'https://x.com/esmerel/status/1346164133499047936'
	},
	{
		text: 'We used Vale inside CircleCI in my last product’s docs site build. Pretty snazzy. Caught lots of spelling and style errors based on default and custom rules.',
		name: 'Connor Gilbert',
		handle: 'connorgilbert',
		date: '2021-02-02',
		url: 'https://x.com/connorgilbert/status/1356461863765086208'
	},
	{
		text: 'Ok, so I saw this and thought, "how useful could vale.sh really be?" I installed it and tested against one small project and fixed 7 different things. Looks like Vale is pretty useful!',
		name: 'Phil Nash',
		handle: 'philnash',
		role: 'Developer experience engineer, Resend',
		date: '2022-10-04',
		url: 'https://x.com/philnash/status/1577264144234909698'
	},
	{
		text: 'I use Vale to force agents to use ASD-STE100 + Google developer documentation style guide',
		name: 'Zack Kanter',
		handle: 'zackkanter',
		role: 'Founder and CEO, Stedi',
		date: '2026-08-11',
		url: 'https://x.com/zackkanter/status/2087295673532293477'
	},
	{
		text: 'You need vale.sh in your life. VSCode plugin + pipeline check and never have this problem again.',
		name: 'Pete Lumbis',
		handle: 'PeteCCDE',
		role: 'Principal engineer, NVIDIA',
		date: '2024-01-23',
		url: 'https://x.com/PeteCCDE/status/1749812702128828559'
	},
	{
		text: 'For example we use a $.docs-editor skill that uses vale.sh for linting along with some style guides.',
		name: 'Dominik Kundel',
		handle: 'dkundel',
		role: 'Developer experience, OpenAI',
		date: '2026-01-14',
		url: 'https://x.com/dkundel/status/2011531333219336525'
	},
	{
		text: 'Shout out to Vale for being straightforward to understand - and it also comes with a GitHub action ready to go',
		name: 'Lorna Mitchell',
		handle: 'lornajane',
		role: 'OpenAPI Technical Steering Committee',
		date: '2021-04-16',
		url: 'https://x.com/lornajane/status/1383011922455433218'
	},
	{
		text: 'In less than a day, I got past "Hello World" with Vale, saw the power with our Jekyll/MD setup, with customizations. Wow!',
		name: 'Mike Jang',
		handle: 'TheMikeJang',
		role: 'Principal technical writer, F5',
		date: '2019-01-10',
		url: 'https://x.com/TheMikeJang/status/1083607269307076608'
	},
	{
		text: "I'm not sure if you author in plaintext (I write in markdown pretty much exclusively now) but I can't recommend Vale enough. I used it with Jared on Flagrant Factions to have baseline style stuff + project specific checks.",
		name: 'Mikey Lombardi',
		handle: 'BigFnMikey',
		role: 'Senior content developer, Microsoft',
		date: '2023-03-08',
		url: 'https://x.com/BigFnMikey/status/1633637846765432836'
	},
	{
		text: 'Vale is like ESLint but for copy/content.',
		name: 'Anthony Shew',
		handle: 'anthonyshew',
		role: 'Turborepo',
		date: '2023-06-05',
		url: 'https://x.com/anthonyshew/status/1665905198198591488'
	},
	{
		text: 'How have I survived so long as a tech writer without a natural-language linter in my workflow?',
		name: 'Phil Davis',
		handle: 'rekiwi',
		role: 'Technical writer',
		date: '2021-10-24',
		url: 'https://x.com/rekiwi/status/1452382051621953543'
	},
	{
		text: 'This is incredible for non-native speakers and for writers in general.',
		name: 'gsimone',
		handle: 'Gsimone',
		role: 'Product engineer',
		date: '2020-12-21',
		url: 'https://x.com/Gsimone/status/1341031345133379587'
	},
	{
		text: 'I *love* the flexibility and power of Vale. Why did it take me so long to implement this?',
		name: 'Russell Dickenson',
		handle: 'RJDickenson',
		date: '2019-04-17',
		url: 'https://x.com/RJDickenson/status/1118629577595609088'
	}
];
