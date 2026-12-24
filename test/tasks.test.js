import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { loadTasks, saveTasks } from '../src/storage.js';
import { addTask, completeTask, deleteTask, listTasks } from '../src/tasks.js';

test('adds a task with default medium priority', () => {
  const tasks = [{ id: 4, title: 'Existing task', completed: false }];
  const task = addTask(tasks, '  Read about Node.js  ');

  assert.deepEqual(task, {
    id: 5,
    title: 'Read about Node.js',
    completed: false,
    priority: 'medium',
  });
});

test('adds a task with high or low priority', () => {
  const tasks = [];
  assert.equal(addTask(tasks, 'DSA', 'high').priority, 'high');
  assert.equal(addTask(tasks, 'Book', 'low').priority, 'low');
});

test('rejects empty title or invalid priority', () => {
  assert.throws(() => addTask([], '   '), /provide a task title/i);
  assert.throws(() => addTask([], 'Test', 'urgent'), /invalid priority/i);
});

test('lists tasks, handles old tasks without priority, and filters by priority', () => {
  const tasks = [
    { id: 1, title: 'Old task', completed: false },
    { id: 2, title: 'Urgent task', completed: true, priority: 'high' },
  ];

  assert.deepEqual(listTasks(tasks), { tasks, total: 2, completed: 1, pending: 1 });
  assert.equal(listTasks(tasks, 'medium').total, 1);
  assert.equal(listTasks(tasks, 'high').total, 1);
});

test('completes and deletes tasks', () => {
  const tasks = [{ id: 1, title: 'Task', completed: false }];
  assert.equal(completeTask(tasks, 1), 'completed');
  assert.equal(completeTask(tasks, 1), 'already-completed');
  assert.equal(completeTask(tasks, 9), 'not-found');

  assert.equal(deleteTask(tasks, 1).id, 1);
  assert.equal(deleteTask(tasks, 1), null);
});

test('saves and loads tasks from JSON file', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'whats-next-test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));

  const filePath = path.join(dir, 'tasks.json');
  assert.deepEqual(await loadTasks(filePath), []);

  const tasks = [];
  addTask(tasks, 'Persist this task', 'high');
  await saveTasks(filePath, tasks);

  assert.deepEqual(await loadTasks(filePath), tasks);
  assert.match(await readFile(filePath, 'utf8'), /Persist this task/);
});
