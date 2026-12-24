const ALLOWED = ['high', 'medium', 'low'];

function checkPriority(priority = 'medium') {
  const clean = String(priority).trim().toLowerCase();
  if (!ALLOWED.includes(clean)) {
    throw new Error('Invalid priority. Use high, medium, or low.');
  }
  return clean;
}

export function addTask(tasks, title, priority = 'medium') {
  if (typeof title !== 'string' || title.trim() === '') {
    throw new Error('Please provide a task title.');
  }

  const highestId = tasks.reduce((highest, task) => Math.max(highest, task.id), 0);
  const task = {
    id: highestId + 1,
    title: title.trim(),
    completed: false,
    priority: checkPriority(priority),
  };

  tasks.push(task);
  return task;
}

export function listTasks(tasks, filterPriority = null) {
  let shownTasks = tasks;

  if (filterPriority) {
    const cleanFilter = checkPriority(filterPriority);
    shownTasks = tasks.filter((task) => (task.priority || 'medium') === cleanFilter);
  }

  const completed = shownTasks.filter((task) => task.completed).length;

  return {
    tasks: shownTasks,
    total: shownTasks.length,
    completed,
    pending: shownTasks.length - completed,
  };
}

export function completeTask(tasks, id) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return 'not-found';
  if (task.completed) return 'already-completed';
  task.completed = true;
  return 'completed';
}

export function deleteTask(tasks, id) {
  const taskIndex = tasks.findIndex((task) => task.id === id);
  if (taskIndex === -1) return null;
  return tasks.splice(taskIndex, 1)[0];
}
