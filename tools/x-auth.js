// Sign-in for the @ProofOfFight X bot: OAuth 2.0 (X gives new apps no OAuth 1.0a keys since Dec 1, 2026).
//
// Secrets (repo Settings > Secrets and variables > Actions): X_CLIENT_ID, X_CLIENT_SECRET (from the app's
// "User authentication settings": Read and write, Automated App or bot, callback https://proofoffight.com/x-connect/).
//
// X's refresh tokens work once: every refresh hands back a new one. So the current refresh token lives on the
// branch `x-bot-state` as x-token.enc, encrypted (AES-256-GCM) with a key made from X_CLIENT_SECRET, and is
// replaced right after each refresh. The repo is public; without the client secret the file is useless.
//
// Connecting (once, or again if the bot ever says the token is gone):
//   node tools/x-auth.js url              prints the "Authorize" link and the verifier for the connect workflow
//   the X Connect workflow (x-connect.yml) waits for the one-time code, trades it for tokens, saves them.
// X's one-time code lasts 30 seconds. The /x-connect/ page shows it with a Copy button; paste it into a second
// X Connect run (only `code` filled in, Run workflow form already open in another tab). The waiting run spots that
// run by its title within two seconds, trades the code in and deletes the run.
'use strict';
const crypto = require('crypto'), { execSync } = require('child_process'), path = require('path');
const ROOT = path.join(__dirname, '..');
const REDIRECT = 'https://proofoffight.com/x-connect/';
const SCOPES = 'tweet.read tweet.write users.read media.write offline.access';
const TOKEN_URL = 'https://api.x.com/2/oauth2/token';
const STATE_BRANCH = 'x-bot-state', STATE_FILE = 'x-token.enc';

function creds() {
  const id = process.env.X_CLIENT_ID, secret = process.env.X_CLIENT_SECRET;
  return id && secret ? { id, secret } : null;
}
const b64url = (buf) => buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function key(secret) { return crypto.createHash('sha256').update('pof-x-state\n' + secret).digest(); }
function encrypt(obj, secret) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key(secret), iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return JSON.stringify({ v: 1, iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), data: data.toString('base64') });
}
function decrypt(text, secret) {
  const j = JSON.parse(text), d = crypto.createDecipheriv('aes-256-gcm', key(secret), Buffer.from(j.iv, 'base64'));
  d.setAuthTag(Buffer.from(j.tag, 'base64'));
  return JSON.parse(Buffer.concat([d.update(Buffer.from(j.data, 'base64')), d.final()]).toString('utf8'));
}

const git = (cmd, input) => execSync('git ' + cmd, { cwd: ROOT, input, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim();
function loadState(secret) {
  try { git('fetch -q origin ' + STATE_BRANCH); } catch (e) { return null; }
  return decrypt(git('show FETCH_HEAD:' + STATE_FILE), secret);
}
// One commit with no history, force-pushed, so old (spent) tokens don't pile up on the branch.
function saveState(state, secret) {
  const env = 'GIT_AUTHOR_NAME="x-bot" GIT_AUTHOR_EMAIL="41898283+github-actions[bot]@users.noreply.github.com" GIT_COMMITTER_NAME="x-bot" GIT_COMMITTER_EMAIL="41898283+github-actions[bot]@users.noreply.github.com" ';
  const blob = git('hash-object -w --stdin', encrypt(state, secret));
  const tree = git('mktree', '100644 blob ' + blob + '\t' + STATE_FILE + '\n');
  const commit = execSync(env + 'git commit-tree ' + tree + ' -m "X bot sign-in (encrypted)"', { cwd: ROOT }).toString().trim();
  for (let i = 0; i < 4; i++) {
    try { git('push -q -f origin ' + commit + ':refs/heads/' + STATE_BRANCH); return; } catch (e) { if (i === 3) throw e; execSync('sleep ' + (2 << i)); }
  }
}

async function tokenCall(params, c) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', authorization: 'Basic ' + Buffer.from(c.id + ':' + c.secret).toString('base64') },
    body: new URLSearchParams(params).toString(),
  });
  const txt = await res.text();
  if (!res.ok) throw new Error('X token call said ' + res.status + ': ' + txt);
  return JSON.parse(txt);
}

// A fresh access token for this run. Saves the new refresh token before anything else happens.
let current = null;   // the state as last saved by this run
async function accessToken() {
  const c = creds(); if (!c) return null;
  const st = loadState(c.secret);
  if (!st || !st.refresh_token) throw new Error('The bot is not connected to X yet (run the X Connect workflow).');
  const t = await tokenCall({ grant_type: 'refresh_token', refresh_token: st.refresh_token, client_id: c.id }, c);
  current = { refresh_token: t.refresh_token || st.refresh_token, saved: new Date().toISOString(), posted: st.posted };
  saveState(current, c.secret);
  return t.access_token;
}

// The UTC day (YYYY-MM-DD) of the last post that went out, so the backup schedule slots post once a day.
// Null when not signed in or nothing is recorded yet. Reads the state without refreshing anything.
function postedDay() {
  const c = creds(); if (!c) return null;
  try { const st = loadState(c.secret); return (st && st.posted) || null; } catch (e) { return null; }
}
// Call after a post went out (needs accessToken() earlier in the same run).
function markPosted(dayStr) {
  const c = creds(); if (!c || !current) return;
  current = Object.assign({}, current, { posted: dayStr });
  saveState(current, c.secret);
}

async function exchange(code, verifier) {
  const c = creds(); if (!c) throw new Error('X_CLIENT_ID / X_CLIENT_SECRET are not set.');
  const t = await tokenCall({ grant_type: 'authorization_code', code, redirect_uri: REDIRECT, code_verifier: verifier, client_id: c.id }, c);
  if (!t.refresh_token) throw new Error('X sent no refresh token (is offline.access in the scopes?)');
  saveState({ refresh_token: t.refresh_token, saved: new Date().toISOString() }, c.secret);
  return t;
}

function authorizeUrl(clientId) {
  const verifier = b64url(crypto.randomBytes(48));
  const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
  const state = b64url(crypto.randomBytes(12));
  const q = new URLSearchParams({ response_type: 'code', client_id: clientId, redirect_uri: REDIRECT, scope: SCOPES, state, code_challenge: challenge, code_challenge_method: 'S256' });
  return { url: 'https://x.com/i/oauth2/authorize?' + q.toString(), verifier, state };
}

module.exports = { accessToken, postedDay, markPosted, exchange, authorizeUrl, encrypt, decrypt, creds, REDIRECT };

if (require.main === module) {
  const [cmd, arg] = process.argv.slice(2);
  (async () => {
    if (cmd === 'url') {
      const a = authorizeUrl(arg || process.env.X_CLIENT_ID);
      console.log('Authorize link:\n' + a.url + '\n\nverifier (give it to the X Connect workflow): ' + a.verifier);
    } else if (cmd === 'wait') {
      // X Connect workflow: wait up to 10 minutes for a second X Connect run titled "xc <code>", then trade the code in.
      const verifier = process.env.X_VERIFIER, repo = process.env.GITHUB_REPOSITORY, gh = process.env.GITHUB_TOKEN;
      if (!verifier || !repo || !gh) throw new Error('X_VERIFIER, GITHUB_REPOSITORY and GITHUB_TOKEN are needed');
      const api = (p, method) => fetch('https://api.github.com/repos/' + repo + p, { method: method || 'GET', headers: { authorization: 'Bearer ' + gh, accept: 'application/vnd.github+json' } });
      const end = Date.now() + 10 * 60 * 1000, since = Date.now() - 60 * 1000, tried = {};
      console.log('Waiting for the one-time code...');
      while (Date.now() < end) {
        const j = await (await api('/actions/workflows/x-connect.yml/runs?event=workflow_dispatch&per_page=10')).json();
        const run = (j.workflow_runs || []).find((r) => /^xc \S+$/.test(r.display_title || '') && Date.parse(r.created_at) > since && !tried[r.id]);
        if (run) {
          tried[run.id] = 1;
          await api('/actions/runs/' + run.id, 'DELETE').catch(() => {});   // the code leaves no trace in the run list
          // Accept the bare code, or the whole x-connect address with ?code= in it; anything else is a wrong paste.
          let code = run.display_title.slice(3);
          const m = /[?&]code=([^&#\s]+)/.exec(code);
          if (m) code = decodeURIComponent(m[1]);
          if (/^https?:/.test(code)) { console.log('That was a link, not the code. Still waiting...'); continue; }
          try { await exchange(code, verifier); } catch (e) { console.log(e.message + '\nStill waiting, try Authorize again...'); continue; }
          console.log('Connected. The bot can post now.');
          return;
        }
        await new Promise((r) => setTimeout(r, 1500));
      }
      throw new Error('No code arrived in 10 minutes.');
    } else if (cmd === 'posted') {
      // For the X bot workflow: prints the UTC day of the last post, or nothing.
      console.log(postedDay() || '');
    } else {
      console.log('usage: node tools/x-auth.js url <client id> | wait | posted');
    }
  })().catch((e) => { console.error(e.message); process.exit(1); });
}
