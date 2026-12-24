export const VALID_PRIORITIES = ['high', 'medium', 'low'];
export const DEFAULT_PRIORITY = 'medium';

/** Validate and normalize a task priority, defaulting to medium when omitted. */
export function validatePriority(priority) {
  if (priority === undefined) {
    return DEFAULT_PRIORITY;
  }

  if (typeof priority !== 'string' || priority.trim() === '') {
    throw new Error(
      `Please provide a priority. Supported priorities are: ${VALID_PRIORITIES.join(', ')}.`,
    );
  }

  const normalized = priority.trim().toLowerCase();

  if (!VALID_PRIORITIES.includes(normalized)) {
    throw new Error(
      `Invalid priority "${priority}". Supported priorities are: ${VALID_PRIORITIES.join(', ')}.`,
    );
  }

  return normalized;
}

/** Return a task's normalized priority, treating missing priorities as medium. */
export function getTaskPriority(task) {
  if (typeof task?.priority === 'string') {
    const normalized = task.priority.trim().toLowerCase();
    if (VALID_PRIORITIES.includes(normalized)) {
      return normalized;
    }
  }

  return DEFAULT_PRIORITY;
}

/** Add a task to the array and return the new task. */
export function addTask(tasks, title, priority) {
  if (typeof title !== 'string' || title.trim() === '') {
    throw new Error('Please provide a task title.');
  }

  const normalizedPriority = validatePriority(priority);
  const highestId = tasks.reduce((highest, task) => Math.max(highest, task.id), 0);
  const task = {
    id: highestId + 1,
    title: title.trim(),
    completed: false,
    priority: normalizedPriority,
  };

  tasks.push(task);
  return task;
}

/** Return the tasks and counts used by the list command, optionally filtered by priority. */
export function listTasks(tasks, priorityFilter) {
  const normalizedFilter =
    priorityFilter === undefined ? undefined : validatePriority(priorityFilter);
  const visibleTasks =
    normalizedFilter === undefined
      ? tasks
      : tasks.filter((task) => getTaskPriority(task) === normalizedFilter);
  const completed = visibleTasks.filter((task) => task.completed).length;

  return {
    tasks: visibleTasks,
    total: visibleTasks.length,
    completed,
    pending: visibleTasks.length - completed,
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
