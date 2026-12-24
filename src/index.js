import chalk from 'chalk';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { loadTasks, saveTasks } from './storage.js';
import { addTask, completeTask, deleteTask, listTasks, getTaskPriority } from './tasks.js';

// This json file contains all the tasks.
const tasksFilePath = fileURLToPath(new URL('../data/tasks.json', import.meta.url));

// Help command
function showHelp() {
  console.log(chalk.bold.cyan("WHAT'S NEXT? — A SIMPLE TASK PLANNER"));
  console.log('\nCommands:');
  console.log('  add <title> [--priority high|medium|low]   Add a new task');
  console.log('  list [--priority high|medium|low]          Show tasks and their status');
  console.log('  done <id>                                  Mark a task as completed');
  console.log('  delete <id>                                Delete a task');
  console.log('  help                                       Show this help message');
  console.log('\nExamples:');
  console.log('  npm start -- add "Complete React resources"');
  console.log('  npm start -- add "Finish DSA assignment" --priority high');
  console.log('  npm start -- list');
  console.log('  npm start -- list --priority high');
  console.log('  npm start -- done 1');
}

// This function takes a string (which should be a task id) and parses it.
function parseTaskId(value) {
  if (!value || !/^\d+$/.test(value) || Number(value) < 1) {
    throw new Error('Please provide a valid task ID, such as 1.');
  }

  return Number(value);
}

function extractPriorityFlag(argumentsList) {
  const remaining_args = [];
  let priority;

  for (let i = 0; i < argumentsList.length; i++) {
    const arg = argumentsList[i];

    if (arg === '--priority') {
      const value = argumentsList[i + 1];

      if (!value || value.startsWith('--')) {
        throw new Error('Please provide a priority after --priority (high, medium, or low).');
      }

      priority = value;
      i++;
    } else if (arg.startsWith('--priority=')) {
      const value = arg.slice('--priority='.length);

      if (!value) {
        throw new Error('Please provide a priority after --priority= (high, medium, or low).');
      }

      priority = value;
    } else {
      remaining_args.push(arg);
    }
  }

  return { priority, remaining_args };
}

function formatPriorityLabel(priority) {
  const label = `[${priority.toUpperCase()}]`;
  if (priority === 'high') return chalk.red(label);
  if (priority === 'medium') return chalk.yellow(label);
  return chalk.green(label);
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
    const { priority, remaining_args } = extractPriorityFlag(argumentsList);
    const task = addTask(tasks, remaining_args.join(' '), priority);
    await saveTasks(tasksFilePath, tasks);

    console.log(chalk.green('✓ Task added successfully!'));
    console.log(`\n  ID: ${task.id}`);
    console.log(`  Task: ${task.title}`);
    console.log(`  Priority: ${task.priority.toUpperCase()}`);
    return;
  }

  if (normalizedCommand === 'list') {
    const { priority, remaining_args } = extractPriorityFlag(argumentsList);

    if (remaining_args.length > 0) {
      throw new Error('Unexpected arguments. Usage: npm start -- list [--priority high|medium|low]');
    }

    const summary = listTasks(tasks, priority);

    console.log(chalk.bold.cyan("WHAT'S NEXT? — YOUR TASKS"));

    if (summary.total === 0) {
      if (priority) {
        console.log(`\nNo ${priority.toLowerCase()} priority tasks found.`);
        return;
      }
      console.log("\nYou don't have any tasks yet!");
      console.log('\nGet started by adding your first task:\n');
      console.log('npm start -- add "My first task"');
      return;
    }

    let maxTextLength = 0;
    for (const task of summary.tasks) {
      const status = task.completed ? '[x]' : '[ ]';
      const lineLength = `${status} ${task.id}. ${task.title}`.length;
      if (lineLength > maxTextLength) {
        maxTextLength = lineLength;
      }
    }

    console.log('');
    for (const task of summary.tasks) {
      const status = task.completed ? '[x]' : '[ ]';
      const taskText = `${status} ${task.id}. ${task.title}`.padEnd(maxTextLength + 2);
      const taskPriority = getTaskPriority(task);
      const badge = formatPriorityLabel(taskPriority);
      console.log(`  ${task.completed ? chalk.dim(`${taskText}[${taskPriority.toUpperCase()}]`) : `${taskText}${badge}`}`);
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