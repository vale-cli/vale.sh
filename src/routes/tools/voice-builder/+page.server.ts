import { error } from '@sveltejs/kit';
import { engineStaged } from '$lib/server/engine';
import { highlight } from '$lib/server/highlight';

// Every check on this page is Vale's, so without the engine there is no page.
export const prerender = engineStaged;

// The same measurement outside the browser, from the plugin's script.
const local = `git clone https://github.com/vale-cli/agent-tools
cd agent-tools/skills/voice

# The four measures of each post, the ranges, and the hold-one-out check
sh scripts/voice.sh profile ~/blog/posts

# The habits, against a folder of writing that isn't yours
sh scripts/voice.sh mine ~/blog/posts ~/other

# Write the ranges as rules into a style of your own
sh scripts/voice.sh rules ~/blog/posts ~/project/styles/House`;

// The style in an agent's loop, for clients without the Vale plugin.
const agent = `codex mcp add vale -- vale mcp
gemini mcp add vale vale mcp
claude mcp add vale -- vale mcp`;

export const load = async () => {
	if (!engineStaged) error(404, 'Not found');
	return {
		local,
		localHtml: await highlight(local, 'bash'),
		agent,
		agentHtml: await highlight(agent, 'bash')
	};
};
