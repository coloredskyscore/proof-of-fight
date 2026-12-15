// X bot timer: at 9:07 AM New York, asks GitHub to run the X bot workflow (x-bot.yml) with "Preview only" off.
// The bot itself skips if today's post already went out, so a late GitHub schedule run on the same day sends nothing.
// Needs one secret, GITHUB_TOKEN: a fine-grained token for coloredskyscore/proof-of-fight with Actions: Read and write.
// GET /check tells you whether the token can see the workflow, without starting anything.
const REPO = 'coloredskyscore/proof-of-fight', WORKFLOW = 'x-bot.yml', BRANCH = 'main';
const API = 'https://api.github.com/repos/' + REPO + '/actions/workflows/' + WORKFLOW;

function nyHour(ms) {
  return Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' }).format(new Date(ms)));
}
function gh(env, path, init) {
  return fetch(API + path, Object.assign({}, init, { headers: {
    authorization: 'Bearer ' + env.GITHUB_TOKEN, accept: 'application/vnd.github+json',
    'x-github-api-version': '2022-11-28', 'user-agent': 'pof-x-timer', 'content-type': 'application/json' } }));
}

export async function startBot(env) {
  if (!env.GITHUB_TOKEN) throw new Error('GITHUB_TOKEN is not set (npx wrangler secret put GITHUB_TOKEN)');
  const res = await gh(env, '/dispatches', { method: 'POST', body: JSON.stringify({ ref: BRANCH, inputs: { preview: 'false' } }) });
  if (res.status !== 204) throw new Error('GitHub said ' + res.status + ': ' + (await res.text()).slice(0, 300));
  return 'X bot started';
}

export default {
  async scheduled(event, env, ctx) {
    const h = nyHour(event.scheduledTime);
    if (h !== 9) { console.log('It is ' + h + ':07 in New York, not 9:07, so this trigger does nothing.'); return; }
    console.log(await startBot(env));   // a throw marks this trigger failed in the Cloudflare dashboard
  },
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/check') {
      if (!env.GITHUB_TOKEN) return new Response('No GITHUB_TOKEN set yet.\n', { status: 500 });
      const res = await gh(env, '');
      return new Response(res.ok ? 'Token works: it can see the X bot workflow. Nothing was started.\n'
        : 'GitHub said ' + res.status + ' for the X bot workflow. Check the token\'s repository and Actions permission.\n', { status: res.ok ? 200 : 502 });
    }
    return new Response('X bot timer: starts the X bot at 9:07 AM New York daily. /check tests the token.\n');
  },
};
