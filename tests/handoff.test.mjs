import test from 'node:test';
import assert from 'node:assert/strict';
import { STATEMENTS, MEETING_ID, assess, createStore, approve, replay, complete, followUps } from '../src/demo/handoff.js';

const byId = (id) => assess(STATEMENTS.find((s) => s.id === id));

test('a decision creates no task', () => {
  const a = byId('M7-01');
  assert.equal(a.kind, 'decision');
  assert.equal(a.status, 'none');
});

test('a first-person commitment with matching owner and date is ready for approval', () => {
  const a = byId('M7-02');
  assert.equal(a.status, 'ready');
  assert.equal(a.owner, 'Ali');
  assert.equal(a.due, '2026-12-18');
});

test('an unassigned request goes to review', () => {
  const a = byId('M7-03');
  assert.equal(a.status, 'review');
  assert.equal(a.reason, 'Confirm owner and date');
});

test('a proposed owner who is not the speaker goes to review', () => {
  const a = byId('M7-04');
  assert.equal(a.status, 'review');
  assert.equal(a.reason, 'Owner conflicts with speaker');
  assert.equal(a.proposedOwner, 'Ali');
});

test('review items cannot be approved and create no reminder', () => {
  const store = createStore();
  const r = approve(store, MEETING_ID, byId('M7-04'));
  assert.equal(r.refused, true);
  assert.equal(followUps(store).length, 0);
});

test('approving a ready item creates exactly one task', () => {
  const store = createStore();
  const r = approve(store, MEETING_ID, byId('M7-02'));
  assert.equal(r.created, true);
  assert.equal(followUps(store).length, 1);
});

test('replaying the meeting does not duplicate an approved task', () => {
  const store = createStore();
  approve(store, MEETING_ID, byId('M7-02'));
  const created = replay(store, MEETING_ID, STATEMENTS, ['M7-02', 'M7-04']);
  assert.equal(created, 0);
  assert.equal(store.tasks.size, 1);
});

test('completing a task removes it from follow-ups', () => {
  const store = createStore();
  const { taskId } = approve(store, MEETING_ID, byId('M7-02'));
  assert.equal(complete(store, taskId), true);
  assert.equal(followUps(store).length, 0);
});

test('an impossible due date goes to review', () => {
  const a = assess({ id: 'X1', speaker: 'Ali', text: 'I will send the file by 2026-02-30.', proposal: { owner: 'Ali', due: '2026-02-30' } });
  assert.equal(a.status, 'review');
  assert.equal(a.reason, 'Due date is not a real date');
});

test('a proposed date that differs from the spoken date goes to review', () => {
  const a = assess({ id: 'X2', speaker: 'Ali', text: 'I will send the file by 2026-12-18.', proposal: { owner: 'Ali', due: '2026-12-20' } });
  assert.equal(a.status, 'review');
});
