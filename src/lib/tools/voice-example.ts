import type { Reading } from './voice';

/**
 * What Vale reads in the three sample posts of ./voice-samples: the example
 * the voice builder shows before anyone has added a piece, so the page has a
 * result on it without loading the engine. tests/tools/voice.test.mjs holds
 * these to what the engine reports.
 */
export const example: { name: string; reading: Reading }[] = [
	{
		name: 'Introducing packages',
		reading: {
			words: 465,
			habits: {
				Contracted: 11,
				Intensifier: 2,
				Question: 2,
				SerialComma: 3,
				StartsBut: 1,
				We: 27,
				You: 5
			},
			ease: 62.6,
			sentence: 17.9,
			paragraph: 1.4,
			long: 18.5
		}
	},
	{
		name: 'Taking Vale Server to the web',
		reading: {
			words: 655,
			habits: {
				Contracted: 3,
				EmDash: 5,
				Exclamation: 3,
				FirstPerson: 1,
				Intensifier: 2,
				Parenthetical: 9,
				Semicolon: 3,
				SerialComma: 1,
				You: 21
			},
			ease: 43.7,
			sentence: 20.5,
			paragraph: 1.8,
			long: 25.6
		}
	},
	{
		name: 'Vale Studio 2.0',
		reading: {
			words: 289,
			habits: {
				Contracted: 4,
				FirstPerson: 1,
				Parenthetical: 2,
				SerialComma: 3,
				Uncontracted: 1,
				You: 11
			},
			ease: 58.4,
			sentence: 17,
			paragraph: 1.9,
			long: 23.2
		}
	}
];
