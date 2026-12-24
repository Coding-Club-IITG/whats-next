
const VALID_PRIORITIES = ['high', 'medium', 'low'];

/** Add a task with a validated priority. */
export function addTask(tasks, title, priority = 'medium') {
  if (typeof title !== 'string' || title.trim() === '') {
    throw new Error('Please provide a task title.');
  }

  if (typeof priority !== 'string' ||
      !VALID_PRIORITIES.includes(priority.trim().toLowerCase())) {
    throw new Error('Priority must be high, medium, or low.');
  }

  const highestId = tasks.reduce(
    (highest, task) => Math.max(highest, task.id),
    0
  );

  const task = {
    id: highestId + 1,
    title: title.trim(),
    completed: false,
    priority: priority.trim().toLowerCase(),
  };

  tasks.push(task);
  return task;
}

/** Return tasks and their completion counts. */
export function listTasks(tasks) {
  const completed = tasks.filter((task) => task.completed).length;

  return {
    tasks,
    total: tasks.length,
    completed,
    pending: tasks.length - completed,
  };
}

/** Mark a task as complete. */
export function completeTask(tasks, id) {
  const task = tasks.find((item) => item.id === id);

  if (!task) return 'not-found';
  if (task.completed) return 'already-completed';

  task.completed = true;
  return 'completed';
}

/** Delete a task by ID. */
export function deleteTask(tasks, id) {
  const taskIndex = tasks.findIndex((task) => task.id === id);

  if (taskIndex === -1) return null;

  return tasks.splice(taskIndex, 1)[0];
}
