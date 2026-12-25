import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { loadTasks, saveTasks } from '../src/storage.js';
import { addTask, getTaskPriority, normalizePriority, completeTask, deleteTask, listTasks } from '../src/tasks.js';

test('adds a task with the next ID and pending status', () => {
  const tasks = [{ id: 4, title: 'Existing task', priority: 'medium', completed: false }];
  const task = addTask(tasks, '  Read about Node.js  ');

  assert.deepEqual(task, {
    id: 5,
    title: 'Read about Node.js',
    priority: 'medium',
    completed: false,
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

// New Tests

test('adds a task with a specific priority', () => {
  const tasks = [{ id: 4, title: 'Existing task', completed: false }];
  const task = addTask(tasks, '  Read about Node.js  ', 'high');

  assert.deepEqual(task, 
    {
      id: 5,
      title: 'Read about Node.js',
      priority: 'high',
      completed: false,
    }
  );
});

test('rejects wrong priority parameter', () => {
  const tasks = [{ id: 4, title: 'Existing task', completed: false }];

  assert.throws(() => addTask(tasks, '  Read about Node.js  ', 'urgent'), /provide a valid priority/i);
});

test('checks backwards compatibility', () => {
  const tasks = [{ id: 5, title: 'Old task', completed: false }];

  assert.deepEqual(listTasks(tasks, 'medium'), {
    tasks,
    total: 1,
    completed: 0,
    pending: 1,
  });
});

test('checks priority extractions', () => {
  const task1 = { id: 1, title: 'Task 1', priority: 'MEDIUM', completed: false };
  const task2 = { id: 2, title: 'Task 2', priority: '  HigH    ', completed: false };

  assert.deepEqual(getTaskPriority(task1), 'medium');
  assert.deepEqual(getTaskPriority(task2), 'high');
});

test('checks priority extraction of old tasks', () => {
  const task = { id: 5, title: 'Old task', completed: false };

  assert.deepEqual(getTaskPriority(task), "medium");
});

test('checks priority normalization', () => {
  assert.deepEqual(normalizePriority(undefined), 'medium');
  assert.deepEqual(normalizePriority('  MEdIum      '), 'medium');
  assert.throws(() => normalizePriority('urgent'), /provide a valid priority/i);
  assert.throws(() => normalizePriority(123), /provide a valid priority/i);
});

test('checks filtering of tasks by high', () => {
  const tasks = [
    { id: 1, title: 'Task1', priority: 'medium', completed: false },
    { id: 2, title: 'Task2', priority: 'high', completed: true },
    { id: 3, title: 'Task3', priority: 'low', completed: false },
    { id: 4, title: 'Task4', priority: 'high', completed: false },
    { id: 5, title: 'Task5', priority: 'medium', completed: true },
    { id: 6, title: 'Task6', priority: 'low', completed: true },
    { id: 7, title: 'Task7', priority: 'high', completed: false },
    { id: 8, title: 'Task8', priority: 'low', completed: true },
    { id: 9, title: 'Task9', priority: 'high', completed: false }
  ];

  const validTasks = tasks.filter((t) => t.priority === 'high')

  assert.deepEqual(listTasks(tasks, 'high'), {
    tasks: validTasks,
    total: 4,
    completed: 1,
    pending: 3,
  });
});

test('checks filtering of tasks by medium', () => {
  const tasks = [
    { id: 1, title: 'Task1', priority: 'medium', completed: false },
    { id: 2, title: 'Task2', priority: 'high', completed: true },
    { id: 3, title: 'Task3', priority: 'low', completed: false },
    { id: 4, title: 'Task4', priority: 'high', completed: false },
    { id: 5, title: 'Task5', priority: 'medium', completed: true },
    { id: 6, title: 'Task6', priority: 'low', completed: true },
    { id: 7, title: 'Task7', priority: 'high', completed: false },
    { id: 8, title: 'Task8', priority: 'low', completed: true },
    { id: 9, title: 'Task9', priority: 'high', completed: false }
  ];

  const validTasks = tasks.filter((t) => t.priority === 'medium')

  assert.deepEqual(listTasks(tasks, 'medium'), {
    tasks: validTasks,
    total: 2,
    completed: 1,
    pending: 1,
  });
});

test('rejects invalid filter', () => {
  const tasks = [
    { id: 1, title: 'Task1', priority: 'medium', completed: false },
    { id: 2, title: 'Task2', priority: 'high', completed: true },
    { id: 3, title: 'Task3', priority: 'low', completed: false },
    { id: 4, title: 'Task4', priority: 'high', completed: false },
    { id: 5, title: 'Task5', priority: 'medium', completed: true },
    { id: 6, title: 'Task6', priority: 'low', completed: true },
    { id: 7, title: 'Task7', priority: 'high', completed: false },
    { id: 8, title: 'Task8', priority: 'low', completed: true },
    { id: 9, title: 'Task9', priority: 'high', completed: false }
  ];

  assert.throws(() => listTasks(tasks, 'urgent'), /provide a valid priority/i);
});