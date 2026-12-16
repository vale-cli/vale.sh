import { highlightAll } from '$lib/server/highlight';
import type { PageServerLoad } from './$types';

// Prerendered, so every snippet on the page is highlighted once per build.
// Each rule here was run as written, and each output is what that run printed.
export const load: PageServerLoad = async () => {
	const html = await highlightAll({
		page: {
			lang: 'plaintext',
			code: `# Install

The binary was built by the release job, and the
archive is signed. Download it, then run the
installer. We wrote the installer ourselves.

## Configure

## Run

Run the tool on a folder. It reads every file there.
It writes a report out. It exits with a code. Then
you fix things.

See [the guide][guide] and [the FAQ][faq].

[guide]: https://example.com
[unused]: https://example.com/old`
		},
		adoc: {
			lang: 'plaintext',
			code: `= Install

The binary was written by the release job.

== Configure

== Run

Run it.`
		},
		run: {
			lang: 'console',
			code: `$ vale install.md install.adoc

 install.md
 3:12   suggestion  'was built' is passive. Who does it?                         House.Passive
 4:9    suggestion  'is signed' is passive. Who does it?                         House.Passive
 7:1    warning     'Configure' has nothing under it.                            House.EmptySection
 11:1   suggestion  Every sentence here is about 5 words long. Vary the length.  House.Rhythm
 15:38  error       Nothing defines 'faq'.                                       House.Links
 18:2   error       Nothing uses 'unused'.                                       House.Links

 install.adoc
 3:12  suggestion  'was written' is passive. Who does it?  House.Passive
 5:1   warning     'Configure' has nothing under it.       House.EmptySection

✖ 2 errors, 2 warnings and 4 suggestions in 2 files.`
		},
		passiveRule: {
			lang: 'yaml',
			code: `# <StylesPath>/House/Passive.yml
extends: script
message: "'%s' is passive. Who does it?"
level: suggestion
scope: sentence
setup: |
  vale := import("vale")
  be := {am: 1, is: 1, are: 1, was: 1, were: 1, be: 1, been: 1, being: 1}
script: |
  matches := []
  words := vale.tagged(scope)
  for i := 1; i < len(words); i++ {
    if words[i].tag == "VBN" && be[words[i-1].text] {
      matches = append(matches, {begin: words[i-1].begin, end: words[i].end})
    }
  }`
		},
		emptyRule: {
			lang: 'yaml',
			code: `# <StylesPath>/House/EmptySection.yml
extends: script
message: "'%s' has nothing under it."
level: warning
scope: raw
script: |
  text := import("text")
  matches := []
  for s in sections {
    if text.trim_space(scope[s.all[0]:s.all[1]]) == "" {
      matches = append(matches, {begin: s.begin, end: s.body[0], args: [s.title]})
    }
  }`
		},
		linksRule: {
			lang: 'yaml',
			code: `# <StylesPath>/House/Links.yml
extends: script
message: "%s '%s'."
level: error
scope: raw
script: |
  matches := []
  for d in definitions {
    if !d.used {
      matches = append(matches, {begin: d.begin, end: d.end, args: ["Nothing uses", d.label]})
    }
  }
  for l in links {
    if l.kind == "reference" && l.target == "" {
      matches = append(matches, {begin: l.begin, end: l.end, args: ["Nothing defines", l.text]})
    }
  }`
		},
		rhythmRule: {
			lang: 'yaml',
			code: `# <StylesPath>/House/Rhythm.yml
extends: script
message: "Every sentence here is about %s words long. Vary the length."
level: suggestion
scope: paragraph
setup: |
  vale := import("vale")
script: |
  matches := []
  lengths := []
  for s in vale.sentences(scope) {
    lengths = append(lengths, len(vale.words(s.text)))
  }
  if len(lengths) >= 4 {
    st := vale.stats(lengths)
    if st.sd < 1.5 {
      matches = append(matches, {begin: 0, end: len(scope), args: [string(int(st.mean))]})
    }
  }`
		},
		moduleCode: {
			lang: 'go',
			code: `text := import("text")

export {
  is_title: func(s) { return text.title(s) == s }
}`
		},
		moduleRule: {
			lang: 'yaml',
			code: `extends: script
message: "Write '%s' in title case."
scope: heading
script: |
  names := import("House/lib/names")
  matches := []
  if !names.is_title(scope) {
    matches = append(matches, {begin: 0, end: len(scope)})
  }`
		},
		keepCode: {
			lang: 'go',
			code: `words := vale.kept("words", scope)
if is_undefined(words) {
  words = vale.keep("words", scope, text.fields(scope))
}`
		},
		auditOut: {
			lang: 'console',
			code: `$ vale audit --sample docs.md styles/House

Measured

    486.87 ms   583 alerts  House.Passive
     57.45 ms     1 alert   House.Rhythm
      0.70 ms     0 alerts  House.EmptySection
      0.47 ms     0 alerts  House.Links

  0.7 ms to compile the style, then 923.4 ms to lint 481963 bytes.`
		}
	});
	return { html };
};
