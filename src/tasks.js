/** The priorities a task is allowed to have. */
export const PRIORITIES = ['high', 'medium', 'low'];

/** Used when the user does not choose a priority. */
export const DEFAULT_PRIORITY = 'medium';

/** Check a priority typed by the user and return it in lowercase. */
export function parsePriority(value) {
  const priority = String(value).trim().toLowerCase();

  if (!PRIORITIES.includes(priority)) {
    throw new Error(
      `Invalid priority "${value}". Please use one of: ${PRIORITIES.join(', ')}.`,
    );
  }

  return priority;
}

/** Return a task's priority. Old tasks saved without one count as medium. */
export function getPriority(task) {
  return task.priority ?? DEFAULT_PRIORITY;
}

/** Add a task to the array and return the new task. */
export function addTask(tasks, title, priority = DEFAULT_PRIORITY) {
  if (typeof title !== 'string' || title.trim() === '') {
    throw new Error('Please provide a task title.');
  }

  const highestId = tasks.reduce((highest, task) => Math.max(highest, task.id), 0);
  const task = {
    id: highestId + 1,
    title: title.trim(),
    completed: false,
    priority: parsePriority(priority),
  };

  tasks.push(task);
  return task;
}

/** Return the tasks and counts used by the list command. */
export function listTasks(tasks, priority) {
  let visibleTasks = tasks;

  if (priority !== undefined) {
    const wanted = parsePriority(priority);
    visibleTasks = tasks.filter((task) => getPriority(task) === wanted);
  }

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