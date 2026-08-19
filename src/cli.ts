import { pathToFileURL } from 'node:url';
import { Store } from './store.js';

export interface CliCommand {
  action: 'add' | 'complete' | 'delete' | 'list';
  taskId?: string;
  title?: string;
}

export async function parseArgs(args: string[]): Promise<CliCommand | null> {
  if (args.length < 3) {
    return null;
  }

  const action = args[2];

  if (action === 'add' && args.length >= 4) {
    return {
      action: 'add',
      title: args.slice(3).join(' ')
    };
  }

  if (action === 'complete' && args.length >= 4) {
    return {
      action: 'complete',
      taskId: args[3]
    };
  }

  if (action === 'delete' && args.length >= 4) {
    return {
      action: 'delete',
      taskId: args[3]
    };
  }

  if (action === 'list') {
    return {
      action: 'list'
    };
  }

  return null;
}

export async function executeCommand(store: Store, command: CliCommand): Promise<string> {
  try {
    switch (command.action) {
      case 'add': {
        if (!command.title) {
          throw new Error('Title is required for add command');
        }
        const task = await store.addTask(command.title);
        return `Task added: ${task.id} - ${task.title}`;
      }

      case 'complete': {
        if (!command.taskId) {
          throw new Error('Task ID is required for complete command');
        }
        const task = await store.completeTask(command.taskId);
        return `Task completed: ${task.id} - ${task.title}`;
      }

      case 'delete': {
        if (!command.taskId) {
          throw new Error('Task ID is required for delete command');
        }
        await store.deleteTask(command.taskId);
        return `Task deleted: ${command.taskId}`;
      }

      case 'list': {
        const tasks = await store.getTasks();
        if (tasks.length === 0) {
          return 'No tasks found';
        }
        return tasks
          .map(task => `${task.id} - ${task.title} ${task.completed ? '[✓]' : '[ ]'}`)
          .join('\n');
      }

      default:
        throw new Error(`Unknown action: ${command.action}`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Command execution failed: ${message}`);
  }
}

export async function runCli(args: string[], storeFilePath: string = './tasks.json'): Promise<void> {
  const command = await parseArgs(args);

  if (!command) {
    console.error(
      'Usage: mon-app <add|complete|delete|list> [args]\n' +
      '  add <title>        - Add a new task\n' +
      '  complete <id>      - Mark task as complete\n' +
      '  delete <id>        - Delete a task\n' +
      '  list               - List all tasks'
    );
    process.exit(1);
  }

  const store = new Store(storeFilePath);

  try {
    const result = await executeCommand(store, command);
    console.log(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error(`Error: ${message}`);
    process.exit(1);
  }
}

// LE POINT D'ENTRÉE. Sans cet appel, `node dist/cli.js add "…"` chargeait le module, définissait
// ses fonctions et sortait en 0 sans rien faire — la CLI n'a jamais tourné depuis son dist/.
//
// La garde est l'équivalent ESM de `require.main === module` : on ne lance `runCli` que si CE
// module est le script que node a démarré. Elle est indispensable, et pas décorative — un
// `runCli(process.argv)` nu s'exécuterait à l'IMPORT, donc pendant `test/cli.test.ts`, qui importe
// `parseArgs` et `executeCommand` : la suite mourrait sur l'usage et son `process.exit(1)`.
if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // STORE_PATH est lu ici comme main.ts le lit déjà : sans cela, la CLI resterait clouée à
  // ./tasks.json pendant que le serveur suivrait la variable, et les deux cesseraient de
  // partager leurs tâches. Le défaut ne change pas.
  runCli(process.argv, process.env.STORE_PATH || './tasks.json').catch((erreur: unknown) => {
    // Un rejet non rattrapé sortirait une trace de pile ; on nomme l'échec comme le fait runCli.
    console.error(`Error: ${erreur instanceof Error ? erreur.message : String(erreur)}`);
    process.exit(1);
  });
}
