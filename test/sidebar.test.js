import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('sidebar guide entry points to its own body alongside the conversation view', () => {
  const client = readFileSync(new URL('../client.js', import.meta.url), 'utf8');
  let definition, factory;
  const seats = [];
  vm.runInNewContext(client, {window: {__ModuleLoader__: {load(module) {factory = module.factory;}}}});
  const ctx = {
    effect: fn => fn(),
    inject: (_deps, fn) => fn(ctx),
    locale: {bind: () => key => key, register() {}},
    sidebarRightTabs: {register(tab) {definition = tab;}},
    slots: {inject: (_name, fn) => fn(), register(options, component) {seats.push({options, component});}},
  };
  factory(() => ({})).apply(ctx);
  assert.equal(definition.kind, 'workspace-file-manager');
  assert.equal(definition.guide[0].title(), 'manager');
  assert.ok(seats.some(({options, component}) => options.name === 'sidebar.right.pane.tab' && options.key === definition.id && typeof component === 'function'));
  assert.ok(seats.some(({options}) => options.name === 'conversation.view'));
});
