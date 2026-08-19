import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Store } from '../src/store.js';
import { promises as fs } from 'fs';
import { join } from 'path';

const testStorePath = join(__dirname, 'test-tasks.json');

describe('Store', () => {
  let store: Store;

  beforeEach(() => {
    store = new Store(testStorePath);
  });

  afterEach(async () => {
    try {
      await fs.unlink(testStorePath);
    } catch {
      // File might not exist, that's ok
    }
  });

  it('should add a task', async () => {
    const task = await store.addTask('Learn TypeScript');
    expect(task.title).toBe('Learn TypeScript');
    expect(task.completed).toBe(false);
    expect(task.id).toBeDefined();
    expect(task.createdAt).toBeDefined();
  });

  it('should retrieve all tasks', async () => {
    await store.addTask('Task 1');
    await store.addTask('Task 2');
    const tasks = await store.getTasks();
    expect(tasks).toHaveLength(2);
    expect(tasks[0].title).toBe('Task 1');
    expect(tasks[1].title).toBe('Task 2');
  });

  it('should complete a task', async () => {
    const addedTask = await store.addTask('Complete me');
    const completedTask = await store.completeTask(addedTask.id);
    expect(completedTask.completed).toBe(true);

    // Verify persistence
    const tasks = await store.getTasks();
    const persistedTask = tasks.find(t => t.id === addedTask.id);
    expect(persistedTask?.completed).toBe(true);
  });

  it('should delete a task', async () => {
    const task1 = await store.addTask('Task 1');
    const task2 = await store.addTask('Task 2');

    await store.deleteTask(task1.id);

    const tasks = await store.getTasks();
    expect(tasks).toHaveLength(1);
    expect(tasks[0].id).toBe(task2.id);
  });

  it('should throw error when completing non-existent task', async () => {
    await expect(store.completeTask('non-existent-id')).rejects.toThrow(
      'Task with id non-existent-id not found'
    );
  });

  it('should throw error when deleting non-existent task', async () => {
    await expect(store.deleteTask('non-existent-id')).rejects.toThrow(
      'Task with id non-existent-id not found'
    );
  });

  it('should persist tasks to JSON file', async () => {
    const task = await store.addTask('Persist me');
    
    // Create new store instance reading same file
    const store2 = new Store(testStorePath);
    const tasks = await store2.getTasks();
    
    expect(tasks).toHaveLength(1);
    expect(tasks[0].id).toBe(task.id);
    expect(tasks[0].title).toBe('Persist me');
    expect(tasks[0].completed).toBe(false);
    expect(tasks[0].createdAt).toBe(task.createdAt);
  });

  it('should return empty array if store file does not exist', async () => {
    const tasks = await store.getTasks();
    expect(tasks).toEqual([]);
  });

  it('should set priority on task creation', async () => {
    const task = await store.addTask('High priority task', 'high');
    expect(task.priority).toBe('high');
  });

  it('should set default priority to medium if not provided', async () => {
    const task = await store.addTask('Default priority task');
    expect(task.priority).toBe('medium');
  });

  it('should update task priority', async () => {
    const addedTask = await store.addTask('Task with priority');
    const updatedTask = await store.updatePriority(addedTask.id, 'high');
    expect(updatedTask.priority).toBe('high');
  });

  it('should persist priority to JSON file', async () => {
    const task = await store.addTask('Persist priority', 'low');
    
    // Create new store instance reading same file
    const store2 = new Store(testStorePath);
    const tasks = await store2.getTasks();
    
    expect(tasks).toHaveLength(1);
    expect(tasks[0].id).toBe(task.id);
    expect(tasks[0].priority).toBe('low');
  });

  it('should persist updated priority to JSON file', async () => {
    const task = await store.addTask('Update priority test', 'low');
    await store.updatePriority(task.id, 'high');
    
    // Create new store instance reading same file
    const store2 = new Store(testStorePath);
    const tasks = await store2.getTasks();
    
    expect(tasks).toHaveLength(1);
    expect(tasks[0].priority).toBe('high');
  });

  it('should throw error when updating priority for non-existent task', async () => {
    await expect(store.updatePriority('non-existent-id', 'high')).rejects.toThrow(
      'Task with id non-existent-id not found'
    );
  });

  it('priorité par défaut', async () => {
    const task = await store.addTask('Task without priority');
    expect(task.priority).toBe('medium');

    // Verify persistence
    const tasks = await store.getTasks();
    const persistedTask = tasks.find(t => t.id === task.id);
    expect(persistedTask?.priority).toBe('medium');
  });

  it('tâche sans champ priorité', async () => {
    // Simulate a task from Lot 1 without priority field
    const store2 = new Store(testStorePath);
    const oldTaskData = [
      {
        id: 'test-id-123',
        title: 'Old task',
        completed: false,
        createdAt: new Date().toISOString()
        // Note: priority field is intentionally missing
      }
    ];
    
    await fs.writeFile(testStorePath, JSON.stringify(oldTaskData, null, 2), 'utf-8');
    
    // Read the task back - it should have priority 'medium' due to backward compatibility
    const tasks = await store2.getTasks();
    expect(tasks).toHaveLength(1);
    expect(tasks[0].priority).toBe('medium');
    expect(tasks[0].title).toBe('Old task');
  });
});
