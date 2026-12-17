// Meeting → approved task. A small, synthetic engineering demonstration.
// Pure functions only, so the same logic runs in the page and in the tests.

export const MEETING_ID = 'M7';

export const STATEMENTS = [
  { id: 'M7-01', speaker: 'Maya', text: 'We agreed to launch the beta on Monday.', proposal: null },
  { id: 'M7-02', speaker: 'Ali', text: 'I will send the revised quote by 2026-12-18.', proposal: { owner: 'Ali', due: '2026-12-18' } },
  { id: 'M7-03', speaker: 'Maya', text: 'Someone should check the mobile layout.', proposal: { owner: null, due: null } },
  { id: 'M7-04', speaker: 'Sara', text: 'I will confirm the venue by 2026-12-19.', proposal: { owner: 'Ali', due: '2026-12-19' } },
];

const COMMITMENT = /^I will (.+) by (\d{4}-\d{2}-\d{2})\.$/;
const DECISION = /^We agreed\b/;
const UNASSIGNED = /^Someone should (.+)\.$/;

function validDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** Decide what a transcript line plus the model's proposed task should become. */
export function assess(stmt) {
  const base = { id: stmt.id, speaker: stmt.speaker };
  if (DECISION.test(stmt.text)) {
    return { ...base, kind: 'decision', status: 'none', reason: 'No task requested' };
  }
  const unassigned = stmt.text.match(UNASSIGNED);
  if (unassigned) {
    return { ...base, kind: 'task', status: 'review', action: unassigned[1], reason: 'Confirm owner and date' };
  }
  const m = stmt.text.match(COMMITMENT);
  if (!m) {
    return { ...base, kind: 'unknown', status: 'review', reason: 'Sentence not understood' };
  }
  const [, action, due] = m;
  const p = stmt.proposal || {};
  if (!validDate(due)) return { ...base, kind: 'task', status: 'review', action, reason: 'Due date is not a real date' };
  if (p.owner !== stmt.speaker) {
    return { ...base, kind: 'task', status: 'review', action, due, proposedOwner: p.owner ?? null, reason: 'Owner conflicts with speaker' };
  }
  if (p.due !== due) return { ...base, kind: 'task', status: 'review', action, due, reason: 'Proposed date differs from what was said' };
  return { ...base, kind: 'task', status: 'ready', action, owner: stmt.speaker, due, reason: 'Approved with evidence' };
}

export function createStore() {
  return { tasks: new Map(), log: [] };
}

export function taskKey(meetingId, statementId) {
  return `${meetingId}:${statementId}`;
}

/** A person approves one ready suggestion. Review items cannot be approved here. */
export function approve(store, meetingId, assessed) {
  if (assessed.status !== 'ready') {
    store.log.push(`Refused ${assessed.id}: ${assessed.reason}`);
    return { created: false, refused: true };
  }
  const key = taskKey(meetingId, assessed.id);
  if (store.tasks.has(key)) {
    store.log.push(`${assessed.id} already exists as ${key}. No duplicate created.`);
    return { created: false, taskId: key };
  }
  store.tasks.set(key, { id: key, owner: assessed.owner, due: assessed.due, action: assessed.action, done: false });
  store.log.push(`Task ${key} created for ${assessed.owner}, due ${assessed.due}.`);
  return { created: true, taskId: key };
}

/** The same meeting is processed again (for example after a retry). */
export function replay(store, meetingId, statements, approvedIds) {
  let created = 0;
  for (const s of statements) {
    const a = assess(s);
    if (a.status === 'ready' && approvedIds.includes(s.id)) {
      if (approve(store, meetingId, a).created) created += 1;
    }
  }
  return created;
}

export function complete(store, taskId) {
  const t = store.tasks.get(taskId);
  if (!t) return false;
  t.done = true;
  store.log.push(`Task ${taskId} completed. Removed from follow-ups.`);
  return true;
}

/** Only approved, open tasks generate reminders. Items in review never do. */
export function followUps(store) {
  return [...store.tasks.values()].filter((t) => !t.done);
}
