const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

/** A fresh copy of the module, with the sockets it opens recorded. */
function load() {
  const opened = [];
  const io = () => {
    const socket = {
      connected: false, active: true, dials: 0,
      on() {}, connect() { this.dials += 1; this.active = true; }, disconnect() { this.active = false; },
    };
    opened.push(socket);
    return socket;
  };
  const exports_ = {};
  const modules = {
    'socket.io-client': { io },
    './token-store': { tokenStore: { getToken: () => 'token' } },
    './auth-session': { onAccessTokenRefreshed: () => () => {}, refreshAccessToken: async () => {} },
    './workspace-scope': { activeWorkspaceSlug: () => 'a' },
  };
  vm.runInNewContext(
    ts.transpileModule(
      fs.readFileSync(path.join(__dirname, '..', 'lib/services/socket-client.ts'), 'utf8'),
      { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
    ).outputText,
    { exports: exports_, module: { exports: exports_ }, process: { env: {} }, require: (name) => modules[name] },
  );
  return { ...exports_, opened };
}

test('the chat uses the connection the bell is still opening', () => {
  const client = load();
  const bell = client.acquireSocket();
  const chat = client.connectSocket('token');
  assert.equal(chat, bell);
  assert.equal(client.opened.length, 1);
  assert.equal(bell.dials, 0);
});

test('a connection that stopped trying is dialled again, not replaced', () => {
  const client = load();
  const first = client.connectSocket('token');
  first.active = false;
  assert.equal(client.connectSocket('token'), first);
  assert.equal(first.dials, 1);
});

test('signing out ends it, and the next sign-in opens a new one', () => {
  const client = load();
  const first = client.connectSocket('token');
  client.disconnectSocket();
  assert.equal(first.active, false);
  assert.notEqual(client.connectSocket('token'), first);
  assert.equal(client.opened.length, 2);
});
