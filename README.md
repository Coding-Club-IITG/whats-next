# What's Next?

What's Next? is a small command-line task planner. It helps you add tasks, see what is still pending, mark finished tasks as complete, and delete tasks. Your tasks are saved in a local JSON file so they are still there the next time you use the program.

## Requirements

- [Node.js](https://nodejs.org/) (an active LTS version)
- npm, which is included with Node.js

You can check your versions with:

```bash
node --version
npm --version
```

## Set up the project

Replace `<repository-url>` with the URL of your fork or the repository you want to use:

```bash
git clone <repository-url>
cd whats-next
npm install
npm start -- help
```

## Commands

Add a task by putting its title after `add`. Use quotes when the title has spaces:



```bash
npm start -- add "Complete React resources"
```


> You can assign priority to the tasks (high|medium|low) using the **'--priority'** flag.

```bash
npm start -- add "Complete React resources" --priority high
```

> By default, in the absence of **'--priority'** flag, the task is assigned medium priority

Example output:

```text
✓ Task added successfully!

  ID: 1
  Task: Complete React resources
```

List all tasks and see the task counts:

```bash
npm start -- list
```

Example output:

```text
WHAT'S NEXT? — YOUR TASKS

  [ ] 1. Complete React resources  [medium]
  [ ] 2. Finish DSA assignment     [low]
  [x] 3. Read about Git branching  [high]

────────────────────────────────────
Total: 3 tasks
Completed: 1
Pending: 2
```



List tasks with priority filter :

```bash
npm start -- list --priority low
```

Example output:

```text
WHAT'S NEXT? — YOUR TASKS
  [ ] 2. Finish DSA assignment     [low]
────────────────────────────────────
Total: 3 tasks
Completed: 1
Pending: 2
```




Mark a task complete by using its ID:

```bash
npm start -- done 2
```

Delete a task by using its ID:

```bash
npm start -- delete 2
```

Show the command list at any time:

```bash
npm start -- help
```

Running `npm start` without a command also displays help. The list command explains how to add a first task when the list is empty. If a command or task ID is invalid, the program shows an error message.

Tasks are stored in `data/tasks.json`. The file is created the first time you run a command that reads or changes tasks. It is local to your copy of the project and is not committed to Git.

## Run the tests

The tests use temporary files and directories, so they do not change your task list:

```bash
npm test
```

The tests use Node.js's built-in test runner.
