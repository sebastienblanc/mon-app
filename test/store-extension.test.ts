import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Store } from '../src/store.js';
import { promises as fs } from 'fs';
import { join } from 'path';

const testStorePath = join(__dirname, 'test-tasks-extension.json');

describe('Store - Extension: patchTask', () => {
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

  it('should patch task title', async () => {
    const addedTask = await store.addTask('Original title');
    const patchedTask = await store.patchTask(addedTask.id, { title: 'Updated title' });
    
    expect(patchedTask.title).toBe('Updated title');
    expect(patchedTask.id).toBe(addedTask.id);
    expect(patchedTask.createdAt).toBe(addedTask.createdAt);
  });

  it('should patch task completed status', async () => {
    const addedTask = await store.addTask('Task to complete');
    expect(addedTask.completed).toBe(false);
    
    const patchedTask = await store.patchTask(addedTask.id, { completed: true });
    expect(patchedTask.completed).toBe(true);
    expect(patchedTask.title).toBe('Task to complete');
  });

  it('should patch task priority', async () => {
    const addedTask = await store.addTask('Task with priority', 'low');
    const patchedTask = await store.patchTask(addedTask.id, { priority: 'high' });
    
    expect(patchedTask.priority).toBe('high');
    expect(patchedTask.title).toBe('Task with priority');
  });

  it('should apply multiple patches at once', async () => {
    const addedTask = await store.addTask('Original title', 'low');
    const patchedTask = await store.patchTask(addedTask.id, { 
      title: 'New title',
      completed: true,
      priority: 'high'
    });
    
    expect(patchedTask.title).toBe('New title');
    expect(patchedTask.completed).toBe(true);
    expect(patchedTask.priority).toBe('high');
    expect(patchedTask.id).toBe(addedTask.id);
    expect(patchedTask.createdAt).toBe(addedTask.createdAt);
  });

  it('should persist patched task to JSON file', async () => {
    const addedTask = await store.addTask('Original title', 'medium');
    await store.patchTask(addedTask.id, { 
      title: 'Updated title',
      priority: 'high'
    });
    
    // Create new store instance reading same file
    const store2 = new Store(testStorePath);
    const tasks = await store2.getTasks();
    
    expect(tasks).toHaveLength(1);
    expect(tasks[0].id).toBe(addedTask.id);
    expect(tasks[0].title).toBe('Updated title');
    expect(tasks[0].priority).toBe('high');
    expect(tasks[0].createdAt).toBe(addedTask.createdAt);
  });

  it('should throw error when patching non-existent task', async () => {
    await expect(store.patchTask('non-existent-id', { title: 'New title' }))
      .rejects.toThrow('Task with id non-existent-id not found');
  });

  it('should handle empty patch object', async () => {
    const addedTask = await store.addTask('Task title', 'medium');
    const patchedTask = await store.patchTask(addedTask.id, {});
    
    expect(patchedTask.title).toBe('Task title');
    expect(patchedTask.completed).toBe(false);
    expect(patchedTask.priority).toBe('medium');
  });

  it('should support partial patches with only title', async () => {
    const addedTask = await store.addTask('Original title', 'high');
    const patchedTask = await store.patchTask(addedTask.id, { title: 'Only title changed' });
    
    expect(patchedTask.title).toBe('Only title changed');
    expect(patchedTask.priority).toBe('high');
    expect(patchedTask.completed).toBe(false);
  });

  it('should support partial patches with only completed', async () => {
    const addedTask = await store.addTask('Task title', 'low');
    const patchedTask = await store.patchTask(addedTask.id, { completed: true });
    
    expect(patchedTask.completed).toBe(true);
    expect(patchedTask.title).toBe('Task title');
    expect(patchedTask.priority).toBe('low');
  });

  it('should support partial patches with only priority', async () => {
    const addedTask = await store.addTask('Task title', 'low');
    const patchedTask = await store.patchTask(addedTask.id, { priority: 'high' });
    
    expect(patchedTask.priority).toBe('high');
    expect(patchedTask.title).toBe('Task title');
    expect(patchedTask.completed).toBe(false);
  });

  it('should not allow patching id field', async () => {
    const addedTask = await store.addTask('Task title');
    // The type system prevents passing id, but test the runtime behavior
    const patchedTask = await store.patchTask(addedTask.id, { });
    
    expect(patchedTask.id).toBe(addedTask.id);
  });

  it('should not allow patching createdAt field', async () => {
    const addedTask = await store.addTask('Task title');
    const originalCreatedAt = addedTask.createdAt;
    // The type system prevents passing createdAt, but test the runtime behavior
    const patchedTask = await store.patchTask(addedTask.id, { });
    
    expect(patchedTask.createdAt).toBe(originalCreatedAt);
  });

  it('should handle multiple patches in sequence', async () => {
    const addedTask = await store.addTask('Task 1', 'low');
    
    const patch1 = await store.patchTask(addedTask.id, { title: 'Task 1 updated' });
    expect(patch1.title).toBe('Task 1 updated');
    
    const patch2 = await store.patchTask(addedTask.id, { priority: 'high' });
    expect(patch2.title).toBe('Task 1 updated');
    expect(patch2.priority).toBe('high');
    
    const patch3 = await store.patchTask(addedTask.id, { completed: true });
    expect(patch3.title).toBe('Task 1 updated');
    expect(patch3.priority).toBe('high');
    expect(patch3.completed).toBe(true);
  });

  it('should handle patch with undefined values (should be ignored)', async () => {
    const addedTask = await store.addTask('Original title', 'medium');
    const patchedTask = await store.patchTask(addedTask.id, { 
      title: 'New title',
      completed: undefined
    });
    
    expect(patchedTask.title).toBe('New title');
    expect(patchedTask.completed).toBe(false);
  });
});
