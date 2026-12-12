import type { Reading } from './voice';

/**
 * What Vale reads in the sample posts of ./voice-samples: the example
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
				Colon: 2,
				Contracted: 11,
				Intensifier: 2,
				Passive: 1,
				Question: 2,
				SerialComma: 3,
				Spelled: 1,
				StartsBut: 1,
				We: 27,
				You: 5
			},
			counted: {
				Contracted: 23.7,
				EmDash: 0,
				Exclamation: 0,
				FirstPerson: 0,
				Parenthetical: 0,
				Question: 4.3,
				Semicolon: 0,
				We: 58.1,
				You: 10.8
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
				Bold: 6,
				Colon: 3,
				Contracted: 3,
				Ellipsis: 3,
				EmDash: 5,
				Exclamation: 3,
				FirstPerson: 1,
				Intensifier: 2,
				Parenthetical: 9,
				Passive: 5,
				Semicolon: 3,
				SerialComma: 1,
				Spelled: 1,
				You: 21
			},
			counted: {
				Contracted: 4.6,
				EmDash: 6.1,
				Exclamation: 1.5,
				FirstPerson: 1.5,
				Parenthetical: 13.7,
				Question: 0,
				Semicolon: 4.6,
				We: 0,
				You: 29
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
				Bold: 1,
				Colon: 3,
				Contracted: 4,
				FirstPerson: 1,
				Parenthetical: 2,
				SerialComma: 3,
				Uncontracted: 1,
				You: 11
			},
			counted: {
				Contracted: 13.8,
				EmDash: 0,
				Exclamation: 0,
				FirstPerson: 3.5,
				Parenthetical: 6.9,
				Question: 0,
				Semicolon: 0,
				We: 0,
				You: 38.1
			},
			ease: 58.4,
			sentence: 17,
			paragraph: 1.9,
			long: 23.2
		}
	},
	{
		name: 'Vale and the OpenAPI Specification',
		reading: {
			words: 739,
			habits: {
				Colon: 8,
				Contracted: 22,
				EmDash: 1,
				FirstPerson: 2,
				Hedge: 4,
				Intensifier: 5,
				Latin: 4,
				Parenthetical: 16,
				Passive: 5,
				SerialComma: 2,
				Spelled: 1,
				ThereIs: 1,
				Transition: 2,
				We: 6,
				You: 30
			},
			counted: {
				Contracted: 29.8,
				EmDash: 1.4,
				Exclamation: 0,
				FirstPerson: 2.7,
				Parenthetical: 20.3,
				Question: 0,
				Semicolon: 0,
				We: 8.1,
				You: 39.2
			},
			ease: 44.3,
			sentence: 23.1,
			paragraph: 1.4,
			long: 26
		}
	},
	{
		name: 'Vale and the OpenAPI Specification, updated',
		reading: {
			words: 583,
			habits: {
				Bold: 2,
				Colon: 1,
				Contracted: 1,
				EmDash: 9,
				Hedge: 1,
				Intensifier: 1,
				Parenthetical: 4,
				Passive: 6,
				Question: 1,
				SerialComma: 4,
				We: 4,
				You: 10
			},
			counted: {
				Contracted: 3.4,
				EmDash: 15.4,
				Exclamation: 0,
				FirstPerson: 0,
				Parenthetical: 6.9,
				Question: 0,
				Semicolon: 0,
				We: 6.9,
				You: 17.2
			},
			ease: 48.1,
			sentence: 18.8,
			paragraph: 1.9,
			long: 27.3
		}
	}
];

/** What Vale reads in the AI draft of ./voice-contrast, which the example is compared with. */
export const exampleContrast: Reading = {
	words: 282,
	habits: {
		Bold: 4,
		Clipped: 1,
		Colon: 5,
		Contracted: 7,
		EmDash: 4,
		Emoji: 2,
		Exclamation: 1,
		Hedge: 3,
		Intensifier: 3,
		Numeral: 2,
		Passive: 12,
		SerialComma: 3,
		Spelled: 1,
		ThereIs: 1,
		Transition: 5,
		Uncontracted: 3,
		We: 2,
		You: 8
	},
	counted: {
		Contracted: 24.8,
		EmDash: 14.2,
		Exclamation: 3.5,
		FirstPerson: 0,
		Parenthetical: 0,
		Question: 0,
		Semicolon: 0,
		We: 7.1,
		You: 28.4
	},
	ease: 46.5,
	sentence: 12.8,
	paragraph: 3.7,
	long: 34
};
