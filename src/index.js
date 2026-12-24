
import chalk from 'chalk';
import { fileURLToPath } from 'node:url';
import { loadTasks, saveTasks } from './storage.js';
import {
  addTask,
  completeTask,
  deleteTask,
  listTasks,
} from './tasks.js';

const tasksFilePath = fileURLToPath(
  new URL('../data/tasks.json', import.meta.url)
);

function showHelp() {
  console.log(chalk.bold.cyan("WHAT'S NEXT? — A SIMPLE TASK PLANNER"));

  console.log('\nCommands:');
  console.log('  add <title> [--priority high|medium|low]');
  console.log('  list           Show all tasks');
  console.log('  done <id>      Complete a task');
  console.log('  delete <id>    Delete a task');
  console.log('  help           Show help');

  console.log('\nExamples:');
  console.log('  npm start -- add "Learn React"');
  console.log('  npm start -- add "Submit assignment" --priority high');
  console.log('  npm start -- add "Read documentation" --priority low');
  console.log('  npm start -- list');
  console.log('  npm start -- done 1');
}

function parseTaskId(value) {
  if (!value || !/^\d+$/.test(value) || Number(value) < 1) {
    throw new Error('Please provide a valid task ID, such as 1.');
  }

  return Number(value);
}

function parseAddArguments(args) {
  const titleParts = [];
  let priority = 'medium';
  let priorityProvided = false;

  for (let i = 0; i < args.length; i++) {
    const argument = args[i];

    if (argument === '--priority') {
      if (priorityProvided) {
        throw new Error('Please specify priority only once.');
      }

      if (!args[i + 1] || args[i + 1].startsWith('--')) {
        throw new Error('Please provide a priority: high, medium, or low.');
      }

      priority = args[++i];
      priorityProvided = true;
    } else if (argument.startsWith('--priority=')) {
      if (priorityProvided) {
        throw new Error('Please specify priority only once.');
      }

      priority = argument.slice('--priority='.length);
      priorityProvided = true;
    } else {
      titleParts.push(argument);
    }
  }

  return {
    title: titleParts.join(' '),
    priority,
  };
}

async function runCommand(command, argumentsList) {
  if (!command || command.toLowerCase() === 'help') {
    showHelp();
    return;
  }

  const normalizedCommand = command.toLowerCase();
  const tasks = await loadTasks(tasksFilePath);

  if (normalizedCommand === 'add') {
    const { title, priority } = parseAddArguments(argumentsList);
    const task = addTask(tasks, title, priority);

    await saveTasks(tasksFilePath, tasks);

    console.log(chalk.green('✓ Task added successfully!'));
    console.log(`\n  ID: ${task.id}`);
    console.log(`  Task: ${task.title}`);
    console.log(`  Priority: ${task.priority.toUpperCase()}`);
    return;
  }

  if (normalizedCommand === 'list') {
    const summary = listTasks(tasks);

    console.log(chalk.bold.cyan("WHAT'S NEXT? — YOUR TASKS"));

    if (summary.total === 0) {
      console.log("\nYou don't have any tasks yet!");
      console.log('\nAdd your first task:');
      console.log('npm start -- add "My first task"');
      return;
    }

    console.log('');

    for (const task of summary.tasks) {
      const status = task.completed ? '[x]' : '[ ]';
      const priority = (task.priority || 'medium').toUpperCase();
      const taskText = `${status} ${task.id}. ${task.title} [${priority}]`;

      if (task.completed) {
        console.log(`  ${chalk.dim(taskText)}`);
      } else if (priority === 'HIGH') {
        console.log(`  ${chalk.red(taskText)}`);
      } else if (priority === 'LOW') {
        console.log(`  ${chalk.gray(taskText)}`);
      } else {
        console.log(`  ${taskText}`);
      }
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

  throw new Error(
    `Unknown command: ${command}. Run "npm start -- help" to see available commands.`
  );
}

const [command, ...argumentsList] = process.argv.slice(2);

try {
  await runCommand(command, argumentsList);
} catch (error) {
  console.error(chalk.red(`Error: ${error.message}`));
  process.exitCode = 1;
}
