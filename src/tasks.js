const VALID_PRIORITIES = ['high', 'medium', 'low'];
/** Add a task to the array and return the new task. */
export function addTask(tasks, title, priority = 'medium') {
  if (typeof title !== 'string' || title.trim() === '') {
    throw new Error('Please provide a task title.');
  }

  const cleanPriority = String(priority).toLowerCase();
  if (!VALID_PRIORITIES.includes(cleanPriority)) {
    throw new Error(`Invalid priority "${priority}". Use high, medium, or low.`);
  }

  const highestId = tasks.reduce((highest, task) => Math.max(highest, task.id), 0);
  const task = {
    id: highestId + 1,
    title: title.trim(),
    completed: false,
    priority: cleanPriority,
  };

  tasks.push(task);
  return task;
}

/** Return the tasks and counts used by the list command. */
export function listTasks(tasks) {
  const completed = tasks.filter((task) => task.completed).length;

  return {
    tasks,
    total: tasks.length,
    completed,
    pending: tasks.length - completed,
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
