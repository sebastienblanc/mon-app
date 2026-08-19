import { promises as fs } from 'fs';
import { Task, Priority, createTask } from './task.js';

const DEFAULT_STORE_PATH = './tasks.json';

export class Store {
  private filePath: string;

  constructor(filePath: string = DEFAULT_STORE_PATH) {
    this.filePath = filePath;
  }

  async addTask(title: string, priority: Priority = 'medium'): Promise<Task> {
    const tasks = await this.readTasks();
    const task = createTask(title, priority);
    tasks.push(task);
    await this.writeTasks(tasks);
    return task;
  }

  async getTasks(): Promise<Task[]> {
    return this.readTasks();
  }

  async completeTask(taskId: string): Promise<Task> {
    const tasks = await this.readTasks();
    const task = tasks.find(t => t.id === taskId);
    
    if (!task) {
      throw new Error(`Task with id ${taskId} not found`);
    }

    task.completed = true;
    await this.writeTasks(tasks);
    return task;
  }

  async deleteTask(taskId: string): Promise<void> {
    const tasks = await this.readTasks();
    const index = tasks.findIndex(t => t.id === taskId);
    
    if (index === -1) {
      throw new Error(`Task with id ${taskId} not found`);
    }

    tasks.splice(index, 1);
    await this.writeTasks(tasks);
  }

  async updatePriority(taskId: string, priority: Priority): Promise<Task> {
    const tasks = await this.readTasks();
    const task = tasks.find(t => t.id === taskId);
    
    if (!task) {
      throw new Error(`Task with id ${taskId} not found`);
    }

    task.priority = priority;
    await this.writeTasks(tasks);
    return task;
  }

  async patchTask(taskId: string, patch: Partial<Omit<Task, 'id' | 'createdAt'>>): Promise<Task> {
    const tasks = await this.readTasks();
    const task = tasks.find(t => t.id === taskId);
    
    if (!task) {
      throw new Error(`Task with id ${taskId} not found`);
    }

    // Apply partial patch to task
    if (patch.title !== undefined) {
      task.title = patch.title;
    }
    if (patch.completed !== undefined) {
      task.completed = patch.completed;
    }
    if (patch.priority !== undefined) {
      task.priority = patch.priority;
    }

    await this.writeTasks(tasks);
    return task;
  }

  private async readTasks(): Promise<Task[]> {
    try {
      const content = await fs.readFile(this.filePath, 'utf-8');
      const rawTasks = JSON.parse(content);
      if (!Array.isArray(rawTasks)) {
        return [];
      }
      // Ensure backward compatibility: tasks without priority field default to 'medium'
      const tasks = rawTasks.map((task: any) => ({
        ...task,
        priority: task.priority ?? 'medium'
      })) as Task[];
      return tasks;
    } catch (error) {
      // File doesn't exist or is corrupted, return empty array
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        return [];
      }
      throw error;
    }
  }

  private async writeTasks(tasks: Task[]): Promise<void> {
    const content = JSON.stringify(tasks, null, 2);
    await fs.writeFile(this.filePath, content, 'utf-8');
  }
}
