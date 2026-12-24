import chalk from 'chalk';
import { fileURLToPath } from 'node:url';
import { loadTasks, saveTasks } from './storage.js';
import { addTask, completeTask, deleteTask, listTasks } from './tasks.js';

const tasksFilePath = fileURLToPath(new URL('../data/tasks.json', import.meta.url));

function showHelp() {
  console.log(chalk.bold.cyan("WHAT'S NEXT? - A SIMPLE TASK PLANNER"));
  console.log('\nCommands:');
  console.log('  add <title> [--priority <level>]   Add a new task (high, medium, low)');
  console.log('  list [--priority <level>]          Show all tasks');
  console.log('  done <id>                          Mark a task as completed');
  console.log('  delete <id>                        Delete a task');
  console.log('  help                               Show this help message');
}

function parseTaskId(value) {
  if (!value || !/^\d+$/.test(value) || Number(value) < 1) {
    throw new Error('Please provide a valid task ID, such as 1.');
  }
  return Number(value);
}

// Finds "--priority <value>" inside argumentsList and removes it from the title words
function getPriorityFlag(args) {
  const words = [];
  let priority = null;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--priority') {
      if (!args[i + 1]) throw new Error('Please provide high, medium, or low after --priority.');
      priority = args[i + 1];
      i++; // skip the priority value
    } else {
      words.push(args[i]);
    }
  }
  return { words, priority };
}

async function runCommand(command, argumentsList) {
  if (!command || command.toLowerCase() === 'help') {
    showHelp();
    return;
  }

  const cmd = command.toLowerCase();
  const tasks = await loadTasks(tasksFilePath);

  if (cmd === 'add') {
    const { words, priority } = getPriorityFlag(argumentsList);
    const task = priority ? addTask(tasks, words.join(' '), priority) : addTask(tasks, words.join(' '));
    await saveTasks(tasksFilePath, tasks);

    console.log(chalk.green('✓ Task added successfully!'));
    console.log(`\n  ID: ${task.id}`);
    console.log(`  Task: ${task.title}`);
    console.log(`  Priority: ${task.priority}`);
    return;
  }

  if (cmd === 'list') {
    const { priority } = getPriorityFlag(argumentsList);
    const summary = listTasks(tasks, priority);

    console.log(chalk.bold.cyan("WHAT'S NEXT? - YOUR TASKS"));
    if (summary.total === 0) {
      console.log("\nNo tasks found!");
      return;
    }

    console.log('');
    for (const task of summary.tasks) {
      const status = task.completed ? '[x]' : '[ ]';
      const badge = `[${(task.priority || 'medium').toUpperCase()}]`;
      const line = `${status} ${task.id}. ${task.title}   ${badge}`;
      console.log(`  ${task.completed ? chalk.dim(line) : line}`);
    }

    console.log(chalk.gray('\n────────────────────────────────────────'));
    console.log(chalk.gray(`  Total: ${summary.total} tasks`));
    console.log(chalk.gray(`  Completed: ${summary.completed}`));
    console.log(chalk.gray(`  Pending: ${summary.pending}`));
    return;
  }

  if (cmd === 'done') {
    const id = parseTaskId(argumentsList[0]);
    const result = completeTask(tasks, id);
    if (result === 'not-found') throw new Error(`Task #${id} was not found.`);
    if (result === 'already-completed') {
      console.log(chalk.yellow(`Task #${id} is already completed.`));
      return;
    }
    await saveTasks(tasksFilePath, tasks);
    console.log(chalk.green(`✓ Task #${id} marked as completed!`));
    return;
  }

  if (cmd === 'delete') {
    const id = parseTaskId(argumentsList[0]);
    const deletedTask = deleteTask(tasks, id);
    if (!deletedTask) throw new Error(`Task #${id} was not found.`);
    await saveTasks(tasksFilePath, tasks);
    console.log(chalk.green(`✓ Task #${id} deleted successfully.`));
    return;
  }

  throw new Error(`Unknown command: ${command}. Run "npm start -- help" to see available commands.`);
}

const [command, ...argumentsList] = process.argv.slice(2);
try {
  await runCommand(command, argumentsList);
} catch (error) {
  console.error(chalk.red(`Error: ${error.message}`));
  process.exitCode = 1;
}
