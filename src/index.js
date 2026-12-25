import chalk from 'chalk';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { loadTasks, saveTasks } from './storage.js';
import { getTaskPriority, addTask, completeTask, deleteTask, listTasks, normalizePriority } from './tasks.js';

// This json file contains all the tasks.
const tasksFilePath = fileURLToPath(new URL('../data/tasks.json', import.meta.url));

// This helper functions parses the priority commands
function parsePriorityOption(argsList) {
  let priority = undefined;
  const remainingArgs = [];

  for(let i = 0; i < argsList.length; i++) {
    if(argsList[i] === '--priority') {
      if(i === (argsList.length - 1))
        throw new Error('Please specify the priority. (Valid priorities : high, medium, and low)');
      else if(priority !== undefined)
        throw new Error('Please specify the priority only once.');
      else 
        priority = argsList[++i];
    }
    else
      remainingArgs.push(argsList[i]);
  }

  return {priority, remainingArgs};
}

// Help command
function showHelp() {
  console.log(chalk.bold.cyan("WHAT'S NEXT? — A SIMPLE TASK PLANNER"));
  console.log('\nCommands:');
  console.log('  add <title>    Add a new task');
  console.log('  list           Show all tasks and their status');
  console.log('  done <id>      Mark a task as completed');
  console.log('  delete <id>    Delete a task');
  console.log('  help           Show this help message');
  console.log('\nOptions:');
  console.log('  add <title> --priority <level>    Specifies task priority during "add"');
  console.log('  list --priority <level>    Filters by priority during "list"');
  console.log('\nExamples:');
  console.log('  npm start -- add "Complete React resources"');
  console.log('  npm start -- add "Finish DSA assignment" --priority high');
  console.log('  npm start -- list');
  console.log('  npm start -- list --priority low');
  console.log('  npm start -- done 1');
}

// This function takes a string (which should be a task id) and parses it.
function parseTaskId(value) {
  if (!value || !/^\d+$/.test(value) || Number(value) < 1) {
    throw new Error('Please provide a valid task ID, such as 1.');
  }

  return Number(value);
}

// The main function responsible for running a command.
async function runCommand(command, argumentsList) {
  // Detect if help command is called
  if (!command || command.toLowerCase() === 'help') {
    showHelp();
    return;
  }

  const normalizedCommand = command.toLowerCase();
  const tasks = await loadTasks(tasksFilePath);

  if (normalizedCommand === 'add') {
    const {priority, remainingArgs} = parsePriorityOption(argumentsList);
    const title = remainingArgs.join(' ');
    const task = addTask(tasks, title, priority);
    await saveTasks(tasksFilePath, tasks);

    console.log(chalk.green('✓ Task added successfully!'));
    console.log(`\n  ID: ${task.id}`);
    console.log(`  Task: ${task.title}`);
    console.log(`  Priority: ${task.priority}`);
    return;
  }

  if (normalizedCommand === 'list') {
    const {priority, remainingArgs} = parsePriorityOption(argumentsList);
    if(remainingArgs.length > 0) {
      throw new Error(`Please enter a valid command.`);
    }
    const summary = listTasks(tasks, priority);

    console.log(chalk.bold.cyan("WHAT'S NEXT? — YOUR TASKS"));

    if (summary.total === 0 && priority === undefined) {
      console.log("\nYou don't have any tasks yet!");
      console.log('\nGet started by adding your first task:\n');
      console.log('npm start -- add "My first task"');
      return;
    }

    if (summary.total === 0) {
      console.log(`\nNo tasks found with ${normalizePriority(priority)} priority!`);
      return;
    }

    console.log('');
    let maxLength = 0;
    for (const task of summary.tasks) {
      if(maxLength < (String(task.id)).length + (task.title).length)
        maxLength = (String(task.id)).length + (task.title).length;
    }
    for (const task of summary.tasks) {
      const status = task.completed ? '[x]' : '[ ]';
      const taskHead = `${status} ${task.id}. ${task.title}`;
      const taskText = `${taskHead.padEnd(maxLength+8)} [${getTaskPriority(task).toUpperCase()}]`;
      console.log(`  ${task.completed ? chalk.dim(taskText) : taskText}`);
    }

    console.log(chalk.gray('\n────────────────────────────────────'));
    console.log(chalk.gray(`Total: ${summary.total} tasks`));
    console.log(chalk.gray(`Completed: ${summary.completed}`));
    console.log(chalk.gray(`Pending: ${summary.pending}`));
    return;
  }

  if (normalizedCommand === 'done') {
    const id = parseTaskId(argumentsList[0]);
    const result = completeTask(tasks, id);

    if (result === 'not-found') {
      throw new Error(`Task #${id} was not found.`);
    }

    if (result === 'already-completed') {
      console.log(chalk.yellow(`Task #${id} is already completed.`));
      return;
    }

    await saveTasks(tasksFilePath, tasks);
    console.log(chalk.green(`✓ Task #${id} marked as completed!`));
    return;
  }

  if (normalizedCommand === 'delete') {
    const id = parseTaskId(argumentsList[0]);
    const deletedTask = deleteTask(tasks, id);

    if (!deletedTask) {
      throw new Error(`Task #${id} was not found.`);
    }

    await saveTasks(tasksFilePath, tasks);
    console.log(chalk.green(`✓ Task #${id} deleted successfully.`));
    return;
  }

  throw new Error(`Unknown command: ${command}. Run "npm start -- help" to see available commands.`);
}

// process.argv is an array containing the cmd line arguments 
// So if you run "node index.js arg1 arg2", then argv = ["node", "index.js", "arg1", "arg2"]
// We remove the first 2 elements by calling slice(2)
const [command, ...argumentsList] = process.argv.slice(2);

try {
  await runCommand(command, argumentsList);
} catch (error) {
  console.error(chalk.red(`Error: ${error.message}`));
  process.exitCode = 1;
}
