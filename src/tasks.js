export const PRIORITIES = ['high', 'medium', 'low'];

/** Older tasks have no priority, so treat them as medium. */
export function getPriority(task) {
  return task.priority || 'medium';
}

/** Throw a helpful error if the priority is not supported. */
function checkPriority(priority) {
  if (!PRIORITIES.includes(priority)) {
    throw new Error(`Invalid priority "${priority}". Use one of: ${PRIORITIES.join(', ')}.`);
  }
}

/** Add a task to the array and return the new task. */
export function addTask(tasks, title, priority = 'medium') {
  if (typeof title !== 'string' || title.trim() === '') {
    throw new Error('Please provide a task title.');
  }

  checkPriority(priority);

  const highestId = tasks.reduce((highest, task) => Math.max(highest, task.id), 0);
  const task = {
    id: highestId + 1,
    title: title.trim(),
    completed: false,
    priority,
  };

  tasks.push(task);
  return task;
}

/** Return the tasks and counts used by the list command. */
export function listTasks(tasks, priority) {
  let selected = tasks;

  if (priority !== undefined) {
    checkPriority(priority);
    selected = tasks.filter((task) => getPriority(task) === priority);
  }

  const completed = selected.filter((task) => task.completed).length;

  return {
    tasks: selected,
    total: selected.length,
    completed,
    pending: selected.length - completed,
  };
}

/** Mark a task as complete, returning a result the CLI can explain. */
export function completeTask(tasks, id) {
  const task = tasks.find((item) => item.id === id);

  if (!task) {
    return 'not-found';
  }

  if (task.completed) {
    return 'already-completed';
  }

  task.completed = true;
  return 'completed';
}

/** Remove a task and return it, or return null when it does not exist. */
export function deleteTask(tasks, id) {
  const taskIndex = tasks.findIndex((task) => task.id === id);

  if (taskIndex === -1) {
    return null;
  }

  return tasks.splice(taskIndex, 1)[0];
}