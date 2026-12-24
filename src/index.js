import chalk from 'chalk';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { loadTasks, saveTasks } from './storage.js';
import { addTask, completeTask, deleteTask, listTasks, PRIORITY } from './tasks.js';



// This json file contains all the tasks.
const tasksFilePath = fileURLToPath(new URL('../data/tasks.json', import.meta.url));

// Help command
function showHelp() {
  console.log(chalk.bold.cyan("WHAT'S NEXT? — A SIMPLE TASK PLANNER"));
  console.log('\nCommands:');
  console.log('  add <title>                                 Add a new task (medium priority by default)');
  console.log('  add <title> --priority (high|medium|low)    Add a new task with specified priority');
  console.log('  list                                        Show all tasks and their status');
  console.log('  list --priority (high|medium|low)           For the specified priority, show all tasks and their status');
  console.log('  done <id>                                   Mark a task as completed');
  console.log('  delete <id>                                 Delete a task');
  console.log('  help                                        Show this help message');
  console.log('\nExamples:');
  console.log('  npm start -- add "Complete React resources"');
  console.log('  npm start -- list');
  console.log('  npm start -- done 1');
}

// This function takes a string (which should be a task id) and parses it.
function parseTaskId(value) {
  if (!value || !/^\d+$/.test(value) || Number(value) < 1) {
    throw new Error('Please provide a valid task ID, such as 1.');
  }

  return Number(value);
}


const checkPriorityValueForAdd = (argumentsList) =>{
  if(argumentsList[1] !== "--priority"){
    throw new Error(`Please add task in correct format - npm start -- add "<task>" --priority (high|medium|low)`);
  }

  let priority = null;

  const argValue = argumentsList[2].toLowerCase();

  if (Object.values(PRIORITY).includes(argValue)) {
    priority = argValue;
  }

  return priority;
}

const checkPriorityValueForList = (argumentsList) =>{
  if(argumentsList[0] !== "--priority"){
    throw new Error(`Please add priority filter in correct format => npm start -- list --priority (high|medium|low)`);
  }

  let priority = null;

  const argValue = argumentsList[1].toLowerCase();

  if (Object.values(PRIORITY).includes(argValue)) {
    priority = argValue;
  }

  if(!priority){
    throw new Error(`Please provide correct priority value => --priority (high|medium|low)`);
  }

  return priority;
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
    
    if(argumentsList.length != 1 && argumentsList.length != 3){

      if(argumentsList.length === 2 && argumentsList[1] === "--priority"){
        throw new Error("Please provide priority of task - (high|medium|low)");
      }

      throw new Error("Please add task in single value");
    }
    const title = argumentsList[0];
    

    let priorityValue = PRIORITY.MEDIUM;

    if(argumentsList.length === 3){
      priorityValue = checkPriorityValueForAdd(argumentsList);
      
      if(!priorityValue){
        throw new Error("Please provide correct priority value - (high|medium|low)");
      }
    }
    
    
    const task = addTask(tasks, title,priorityValue);
    await saveTasks(tasksFilePath, tasks);

    console.log(chalk.green('✓ Task added successfully!'));
    console.log(`\n  ID: ${task.id}`);
    console.log(`  Task: ${task.title}`);
    return;
  }

  if (normalizedCommand === 'list') {

    if(argumentsList.length != 0 && argumentsList.length != 2){

      if(argumentsList.length === 1 && argumentsList[0] === "--priority"){
        throw new Error("Please provide priority of task - (high|medium|low)");
      }

      throw new Error(`Invalid Priority filter syntax.\nPlease Provide priority in correct syntax to filter task based on priority  "npm start -- list --priority (high|medium|low)"`);
    }

    const summary = listTasks(tasks);

    console.log(chalk.bold.cyan("WHAT'S NEXT? — YOUR TASKS"));

    if (summary.total === 0) {
      console.log("\nYou don't have any tasks yet!");
      console.log('\nGet started by adding your first task:\n');
      console.log('npm start -- add "My first task"');
      return;
    }

    console.log('');


    const priorityFilterValue = argumentsList.length ? checkPriorityValueForList(argumentsList) : null;
    
    
    
    let maxTaskLength = 0;
    for (let i = 0; i < tasks.length; i++) {
      const task = tasks[i];
      if (task.title.length > maxTaskLength) {
        maxTaskLength = task.title.length;
      }
    }
    

    const maxIdLength = String(summary.tasks[summary.tasks.length - 1]?.id || 0).length;
    for (const task of summary.tasks) {
      const taskPriority = task.priority ?? PRIORITY.MEDIUM;
      
      
      if(priorityFilterValue && (taskPriority !== priorityFilterValue)){
        continue;
      }

      const paddedId = `${task.id}.`.padEnd(maxIdLength);
      const paddedTitle = task.title.padEnd(maxTaskLength + 2);
      
      const priorityText = PRIORITY.getPriorityColorText(taskPriority);
      
      const status = task.completed ? '[x]' : '[ ]';
      const taskText = `${status} ${paddedId} ${paddedTitle}`;

      if(task.completed){
        console.log(chalk.dim(taskText));
      }else{
        console.log(taskText,priorityText); 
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
