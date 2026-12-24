const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };

function checkPriority(priority) {
  if (!['high', 'medium', 'low'].includes(priority)) {
    throw new Error(`Invalid priority "${priority}". Use high, medium, or low.`);
  }

  return priority;
}

/** Add a task to the array and return the new task. */
export function addTask(tasks, title, priority = 'medium') {
  if (typeof title !== 'string' || title.trim() === '') {
    throw new Error('Please provide a task title.');
  }

  const validPriority = checkPriority(priority);
  const highestId = tasks.reduce((highest, task) => Math.max(highest, task.id), 0);
  const task = {
    id: highestId + 1,
    title: title.trim(),
    completed: false,
    priority: validPriority,
  };

  tasks.push(task);
  return task;
}

/** Return the tasks and counts used by the list command. */
export function listTasks(tasks, priorityFilter) {
  if (priorityFilter !== undefined) {
    checkPriority(priorityFilter);
  }

  const filtered = priorityFilter
    ? tasks.filter((task) => (task.priority || 'medium') === priorityFilter)
    : tasks;

  const sorted = [...filtered].sort((a, b) => {
    const first = PRIORITY_ORDER[a.priority || 'medium'];
    const second = PRIORITY_ORDER[b.priority || 'medium'];
    if (first !== second) {
      return first - second;
    }
    return a.id - b.id;
  });

  const completed = sorted.filter((task) => task.completed).length;

  return {
    tasks: sorted,
    total: sorted.length,
    completed,
    pending: sorted.length - completed,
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
