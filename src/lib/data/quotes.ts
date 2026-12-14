/**
 * What teams have written about running Vale, for the landing page.
 *
 * Each quote is copied word for word from the post it links to, and each
 * post is an entry in media.json. Check a new one against its source before
 * adding it, and don't trim a sentence to make it fit.
 */
export type Quote = {
	text: string;
	/** The author, or the team when the library names no one. */
	by: string;
	org: string;
	url: string;
	/** The org's mark, as adopters.json gives it: a Simple Icons slug or an avatar. */
	mark: { slug?: string; avatar?: string };
};

export const quotes: Quote[] = [
	{
		text: 'Vale has helped us cut down on editing time, reduced the mental toll on writers, and even enabled contributors to amend their own contributions before we get to reviewing their pull request.',
		by: 'Documentation team',
		org: 'Datadog',
		mark: { slug: 'datadog' },
		url: 'https://www.datadoghq.com/blog/engineering/how-we-use-vale-to-improve-our-documentation-editing-process/'
	},
	{
		text: 'Vale is optimized for speed and when made part of a build its runtime impact is negligible, but its value in catching typos and common errors is great.',
		by: 'Jeroen Leenarts',
		org: 'Stream',
		mark: { avatar: '/users/avatars/GetStream.png' },
		url: 'https://getstream.io/blog/linting-documentation-with-vale/'
	},
	{
		text: 'Since adopting a modern Docs as Code workflow with Vale as a linter, contributions have grown significantly.',
		by: 'François Violette',
		org: 'Contentsquare',
		mark: { avatar: '/users/avatars/contentsquare.png' },
		url: 'https://engineering.contentsquare.com/2023/using-vale-to-help-engineers-become-better-writers/'
	},
	{
		text: 'The ability to aid the review process is truly what makes Vale an asset for any documentation team or teams that publish content.',
		by: 'Karl Cardenas',
		org: 'Spectro Cloud',
		mark: { avatar: '/users/avatars/spectrocloud.png' },
		url: 'https://www.spectrocloud.com/blog/how-we-use-vale-to-enforce-better-writing-in-docs-and-beyond'
	}
];
