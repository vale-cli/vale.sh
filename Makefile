# The search index behind /library is published here, from this repository's
# own src/lib/data/media.json and blog posts, to the Algolia index the page queries.
#
# Publishing needs ALGOLIA_ADMIN_KEY; without it the step scrapes, reports what
# it would send, and stops, so a local build needs no credential. See
# script/index/main.go.
define build_index
	cd script/index && go build -ldflags="-s -w" -o $(CURDIR)/bin/index-media .
	$(CURDIR)/bin/index-media
endef

.PHONY: all build preview index media configs brand tools voice guides test-guides terminal

all: build

build:
	node script/packages.mjs
	node script/assets.mjs
	node script/wasm.mjs
	$(call build_index)
	pnpm run build

preview:
	$(call build_index)
	pnpm run build -- -b ${DEPLOY_PRIME_URL}

# Rebuild the index alone, for checking a media.json edit without a full build.
index:
	$(call build_index)

# Refresh the description, image and site of each media.json entry from its
# OpenGraph tags. Additive: it fills fields in, and never drops an entry.
media:
	cd script/media && go run . -root $(CURDIR)

# Refresh the patterns /tools/ai-detector runs from the ai-tells package's
# latest release.
tools:
	node script/tools.mjs

# Run Vale over script/terminal, the files, rules and templates the home page's
# terminal shows, and record each run in src/lib/data/terminal.json. Runs the
# `vale` on PATH, or VALE=<path> for another. `vale sync` installs the Rust
# grammar first; a Vale built from source fetches it from VALE_GRAMMARS_URL.
terminal:
	cd script/terminal && $${VALE:-vale} sync
	node script/terminal.mjs

# Copy the voice builder's habit rules from the Vale plugin's voice skill, at
# the commit in script/agent-tools-ref.mjs. AGENT_TOOLS=<checkout> reads a
# local one instead.
voice:
	node script/voice.mjs

# Re-read the open style guides behind /guides from their repositories, and
# measure each one's strictness on the sample in script/guides/corpus. That
# step runs $VALE or `vale` from PATH; without either, the last numbers stay.
guides:
	node script/guides.mjs

# The unit tests for how /guides reads a guide's decisions from its rules.
test-guides:
	node --test script/guides/decisions.test.mjs

# Re-read the public .vale.ini files the adopters list points at and rebuild
# the counts the generator shows. Run it when adopters.json changes.
configs:
	node script/configs/main.mjs

# Count what the adopters' repos do with Vale -- CI, workflow runs, house
# rules, adoption dates -- plus downloads and the public config count, for the
# figures on /adopters. Needs GITHUB_TOKEN; run it after `configs`, since it
# reads the sampled configs. The stats workflow runs both weekly.
stats:
	GITHUB_TOKEN=$${GITHUB_TOKEN:-$$(gh auth token)} node script/adopters-stats.mjs

# Re-render the /adopters social card from the current data. Run it after
# `stats`; the PNG is committed.
og-adopters:
	node script/build-og-adopters.mjs

# Re-render the home page's social card. Run it when the headline or the
# hero's example changes; the PNG is committed.
og-home:
	node script/build-og-home.mjs

# Re-render the main pages' social cards. Run it when a page's headline
# changes; the PNGs are committed.
og-pages:
	node script/build-og-pages.mjs

# Rebuild /explorer alone, without the rest of a build. `build` runs this too,
# so the page follows the package library on its own; this is for checking that
# step by itself.
packages:
	node script/packages.mjs
	node script/assets.mjs

# Rebuild static/brand and the favicons from the mark's geometry. Needs
# rsvg-convert and `pip install -r script/brand/requirements.txt`.
brand:
	python3 script/brand/main.py
