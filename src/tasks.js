/** Add a task to the array and return the new task. */
export function addTask(tasks, title, priority = 'medium') {

  const valid_priority = normalizePriority(priority);

  if (typeof title !== 'string' || title.trim() === '') {
    throw new Error('Please provide a task title.');
  }

  const highestId = tasks.reduce((highest, task) => Math.max(highest, task.id), 0);
  const task = {
    id: highestId + 1,
    title: title.trim(),
    completed: false,
    priority: valid_priority,
  };

  tasks.push(task);
  return task;
}

/** Return the tasks and counts used by the list command. */
export function listTasks(tasks, priorityFilter) {
  let filtered_tasks = tasks;

  if (priorityFilter !== undefined) {
    const normalized_filter = normalizePriority(priorityFilter);
    filtered_tasks = tasks.filter((task) => getTaskPriority(task) === normalized_filter);
  }

  const completed = filtered_tasks.filter((task) => task.completed).length;

  return {
    tasks: filtered_tasks,
    total: filtered_tasks.length,
    completed,
    pending: filtered_tasks.length - completed,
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

const valid_properties = ['high','medium','low'];

export const normalizePriority = (value='medium') => {
      if(typeof value!=='string') {
        throw new Error('Invalid priority. Please use high,medium or low.');
      }

      const normalized= value.trim().toLowerCase();

      if(!valid_properties.includes(normalized)) {
        throw new Error(`Invalid priority "${value}". Please use high, medium, or low.`);
      }

      return normalized;
}

export const getTaskPriority = (task) => {
  return task.priority ? task.priority.toLowerCase() : 'medium';
}


