import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { loadTasks, saveTasks } from '../src/storage.js';
import { addTask, completeTask, deleteTask, getTaskPriority, listTasks } from '../src/tasks.js';

test('adds a task with the next ID, pending status, and default medium priority', () => {
  const tasks = [{ id: 4, title: 'Existing task', completed: false }];
  const task = addTask(tasks, '  Read about Node.js  ');

  assert.deepEqual(task, {
    id: 5,
    title: 'Read about Node.js',
    completed: false,
    priority: 'medium',
  });
  assert.equal(tasks.length, 2);
});

test('adds tasks with explicit supported priorities', () => {
  const tasks = [];

  const highTask = addTask(tasks, 'Finish DSA assignment', 'high');
  const lowTask = addTask(tasks, 'Read a book', 'LOW');

  assert.equal(highTask.priority, 'high');
  assert.equal(lowTask.priority, 'low');
});

test('rejects invalid task priorities', () => {
  assert.throws(
    () => addTask([], 'Test task', 'urgent'),
    /invalid priority.*high, medium, low/i,
  );
  assert.throws(
    () => addTask([], 'Test task', '   '),
    /provide a priority.*high, medium, low/i,
  );
});

test('rejects an empty task title', () => {
  assert.throws(() => addTask([], '   '), /provide a task title/i);
});

test('lists tasks and returns correct counts', () => {
  const tasks = [
    { id: 1, title: 'Pending task', completed: false },
    { id: 2, title: 'Finished task', completed: true },
  ];

  assert.deepEqual(listTasks(tasks), {
    tasks,
    total: 2,
    completed: 1,
    pending: 1,
  });
  assert.deepEqual(listTasks([]), {
    tasks: [],
    total: 0,
    completed: 0,
    pending: 0,
  });
});

test('treats existing tasks without a priority as medium', () => {
  assert.equal(getTaskPriority({ id: 1, title: 'Legacy task', completed: false }), 'medium');
  assert.equal(getTaskPriority({ id: 2, title: 'High task', completed: false, priority: 'high' }), 'high');
});

test('filters tasks by priority and updates counts', () => {
  const tasks = [
    { id: 1, title: 'Legacy task', completed: false },
    { id: 2, title: 'Urgent task', completed: false, priority: 'high' },
    { id: 3, title: 'Completed high task', completed: true, priority: 'high' },
    { id: 4, title: 'Low task', completed: false, priority: 'low' },
  ];

  const highSummary = listTasks(tasks, 'high');
  assert.equal(highSummary.total, 2);
  assert.equal(highSummary.completed, 1);
  assert.equal(highSummary.pending, 1);
  assert.deepEqual(
    highSummary.tasks.map((task) => task.id),
    [2, 3],
  );

  const mediumSummary = listTasks(tasks, 'medium');
  assert.equal(mediumSummary.total, 1);
  assert.equal(mediumSummary.tasks[0].id, 1);

  assert.throws(
    () => listTasks(tasks, 'critical'),
    /invalid priority.*high, medium, low/i,
  );
});

test('completes an existing task', () => {
  const tasks = [{ id: 1, title: 'Task', completed: false }];

  assert.equal(completeTask(tasks, 1), 'completed');
  assert.equal(tasks[0].completed, true);
});

test('handles missing and already completed tasks', () => {
  const tasks = [{ id: 1, title: 'Task', completed: true }];

  assert.equal(completeTask(tasks, 2), 'not-found');
  assert.equal(completeTask(tasks, 1), 'already-completed');
});

test('deletes an existing task', () => {
  const task = { id: 1, title: 'Task', completed: false };
  const tasks = [task];

  assert.equal(deleteTask(tasks, 1), task);
  assert.deepEqual(tasks, []);
});

test('returns null when asked to delete a missing task', () => {
  assert.equal(deleteTask([], 8), null);
});

test('uses the highest remaining ID plus one after a deletion', () => {
  const tasks = [
    { id: 1, title: 'First', completed: false },
    { id: 3, title: 'Third', completed: false },
  ];

  const task = addTask(tasks, 'Next');

  assert.equal(task.id, 4);
});

test('creates a missing file and persists tasks using a temporary directory', async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'whats-next-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));

  const filePath = path.join(directory, 'nested', 'tasks.json');
  assert.deepEqual(await loadTasks(filePath), []);

  const tasks = [];
  addTask(tasks, 'Persist this task');
  await saveTasks(filePath, tasks);

  assert.deepEqual(await loadTasks(filePath), tasks);
  assert.match(await readFile(filePath, 'utf8'), /Persist this task/);
});

test('reports malformed JSON without changing the file', async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'whats-next-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));

  const filePath = path.join(directory, 'tasks.json');
  const malformedContents = '{ this is not valid JSON';
  await writeFile(filePath, malformedContents, 'utf8');

  await assert.rejects(loadTasks(filePath), /invalid JSON/i);
  assert.equal(await readFile(filePath, 'utf8'), malformedContents);
});
