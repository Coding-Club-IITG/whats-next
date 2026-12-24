import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { loadTasks, saveTasks } from '../src/storage.js';
import { addTask, completeTask, deleteTask, listTasks, getTaskPriority } from '../src/tasks.js';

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

test('adds tasks with explicit priorities and normalizes casing', () => {
  const tasks = [];
  const highTask = addTask(tasks, 'Finish DSA assignment', 'HIGH');
  const lowTask = addTask(tasks, 'Read a book', ' low ');
  const mediumTask = addTask(tasks, 'Complete React resources', 'medium');

  assert.equal(highTask.priority, 'high');
  assert.equal(lowTask.priority, 'low');
  assert.equal(mediumTask.priority, 'medium');
});

test('rejects invalid priorities when adding or filtering tasks', () => {
  assert.throws(() => addTask([], 'Task', 'urgent'), /invalid priority/i);
  assert.throws(() => listTasks([], 'critical'), /invalid priority/i);
});

test('treats legacy tasks without a priority field as medium', () => {
  const legacyTask = { id: 1, title: 'Old task', completed: false };
  assert.equal(getTaskPriority(legacyTask), 'medium');

  const summary = listTasks([legacyTask], 'medium');
  assert.equal(summary.total, 1);
  assert.deepEqual(summary.tasks, [legacyTask]);
});

test('filters tasks by priority and updates counts', () => {
  const tasks = [
    { id: 1, title: 'DSA', completed: false, priority: 'high' },
    { id: 2, title: 'React', completed: true },
    { id: 3, title: 'Book', completed: false, priority: 'low' },
    { id: 4, title: 'Lab', completed: true, priority: 'high' },
  ];

  const highSummary = listTasks(tasks, 'high');
  assert.equal(highSummary.total, 2);
  assert.equal(highSummary.completed, 1);
  assert.equal(highSummary.pending, 1);
  assert.deepEqual(
    highSummary.tasks.map((t) => t.id),
    [1, 4],
  );
});
