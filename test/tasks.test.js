
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { loadTasks, saveTasks } from '../src/storage.js';
import {
  addTask,
  completeTask,
  deleteTask,
  listTasks,
} from '../src/tasks.js';

test('adds a task with the next ID and pending status', () => {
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
  addTask(tasks, 'Persist this task', 'high');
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

// New priority tests

test('adds a task with high priority', () => {
  const tasks = [];
  const task = addTask(tasks, 'Submit project', 'high');

  assert.equal(task.priority, 'high');
});

test('adds a task with low priority', () => {
  const task = addTask([], 'Read documentation', 'low');

  assert.equal(task.priority, 'low');
});

test('defaults task priority to medium', () => {
  const task = addTask([], 'Complete assignment');

  assert.equal(task.priority, 'medium');
});

test('normalizes uppercase priority values', () => {
  const task = addTask([], 'Important task', 'HIGH');

  assert.equal(task.priority, 'high');
});

test('rejects invalid priority values', () => {
  assert.throws(
    () => addTask([], 'Invalid task', 'urgent'),
    /priority must be high, medium, or low/i
  );
});

test('rejects non-string priority values', () => {
  assert.throws(
    () => addTask([], 'Invalid task', null),
    /priority must be high, medium, or low/i
  );
});
