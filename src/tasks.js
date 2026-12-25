/** Defining allowed priorities */
const validPriorities = ["high", "medium", "low"];
const defaultPriority = "medium";

/** Validating the input priority */
export function normalizePriority(priority) {
  if (priority === undefined)
    return defaultPriority;

  if(typeof priority !== 'string' || !validPriorities.includes(priority.trim().toLowerCase()))
    throw new Error('Please provide a valid priority. (Valid Priorities: high, medium, and low.)');

  return priority.trim().toLowerCase();
}

/** Extracting task priority */
export function getTaskPriority(task) {
  if(!task)
    throw new Error('Task not found!');
  
  const realPriority = normalizePriority(task.priority ?? undefined);
  return realPriority;
}

/** Add a task to the array and return the new task. */
export function addTask(tasks, title, priority) {
  if (typeof title !== 'string' || title.trim() === '') {
    throw new Error('Please provide a task title.');
  }

  const realPriority = normalizePriority(priority);

  const highestId = tasks.reduce((highest, task) => Math.max(highest, task.id), 0);
  const task = {
    id: highestId + 1,
    title: title.trim(),
    priority: realPriority,
    completed: false,
  };

  tasks.push(task);
  return task;
}

/** Return the tasks and counts used by the list command. */
export function listTasks(tasks, priorityFilter) {
  let filteredTasks = tasks;

  if(priorityFilter !== undefined) {
    const filter = normalizePriority(priorityFilter);
    filteredTasks = tasks.filter((task) => (getTaskPriority(task) === filter));
  }

  const completed = filteredTasks.filter((task) => task.completed).length;

  return {
    tasks: filteredTasks,
    total: filteredTasks.length,
    completed,
    pending: filteredTasks.length - completed,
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
