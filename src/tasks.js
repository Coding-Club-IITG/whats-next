import chalk from "chalk";

/** Add a task to the array and return the new task. */
export function addTask(tasks, title, priority) {
  if (typeof title !== 'string' || title.trim() === '') {
    throw new Error('Please provide a task title.');
  }

  const highestId = tasks.reduce((highest, task) => Math.max(highest, task.id), 0);
  const task = {
    id: highestId + 1,
    title: title.trim(),
    ...(priority !== undefined && { priority }),
    completed: false,
  };

  tasks.push(task);
  return task;
}

/** Return the tasks and counts used by the list command. */
export function listTasks(tasks) {
  let completed = 0;
  let maxTaskLength = 0;
  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i];

    if (task.completed) {
      completed++;
    }

    if (task.title.length > maxTaskLength) {
      maxTaskLength = task.title.length;
    }
  }
  
  
  return {
    tasks,
    total: tasks.length,
    completed,
    pending: tasks.length - completed,
    maxTaskLength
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


export const PRIORITY = {
  HIGH:"high",
  MEDIUM:"medium",
  LOW:"low",
  getPriorityColorText(priority){
    if(priority === this.HIGH){
      return chalk.red("[high]");
    }else if(priority === this.MEDIUM){
      return chalk.yellow("[medium]");
    }else{
      return chalk.green("[low]");
    }
  }
}