import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Store } from '../src/store';
import { promises as fs } from 'fs';
import { join } from 'path';

const testStorePath = join(__dirname, 'test-priorite-tasks.json');

describe('Store - Priority functionality (E1)', () => {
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

  describe('Priority defaults and creation', () => {
    it('should set default priority to medium when not provided', async () => {
      const task = await store.addTask('Task without explicit priority');
      expect(task.priority).toBe('medium');
    });

    it('should set priority to low when explicitly provided', async () => {
      const task = await store.addTask('Low priority task', 'low');
      expect(task.priority).toBe('low');
    });

    it('should set priority to medium when explicitly provided', async () => {
      const task = await store.addTask('Medium priority task', 'medium');
      expect(task.priority).toBe('medium');
    });

    it('should set priority to high when explicitly provided', async () => {
      const task = await store.addTask('High priority task', 'high');
      expect(task.priority).toBe('high');
    });
  });

  describe('Priority persistence', () => {
    it('should persist default priority (medium) to JSON file', async () => {
      const task = await store.addTask('Persist default priority');
      
      // Create new store instance reading same file
      const store2 = new Store(testStorePath);
      const tasks = await store2.getTasks();
      
      expect(tasks).toHaveLength(1);
      expect(tasks[0].priority).toBe('medium');
    });

    it('should persist explicit low priority to JSON file', async () => {
      const task = await store.addTask('Persist low priority', 'low');
      
      // Create new store instance reading same file
      const store2 = new Store(testStorePath);
      const tasks = await store2.getTasks();
      
      expect(tasks).toHaveLength(1);
      expect(tasks[0].priority).toBe('low');
    });

    it('should persist explicit high priority to JSON file', async () => {
      const task = await store.addTask('Persist high priority', 'high');
      
      // Create new store instance reading same file
      const store2 = new Store(testStorePath);
      const tasks = await store2.getTasks();
      
      expect(tasks).toHaveLength(1);
      expect(tasks[0].priority).toBe('high');
    });

    it('should maintain priority across multiple tasks', async () => {
      await store.addTask('Low priority task', 'low');
      await store.addTask('Medium priority task', 'medium');
      await store.addTask('High priority task', 'high');
      
      // Create new store instance reading same file
      const store2 = new Store(testStorePath);
      const tasks = await store2.getTasks();
      
      expect(tasks).toHaveLength(3);
      expect(tasks[0].priority).toBe('low');
      expect(tasks[1].priority).toBe('medium');
      expect(tasks[2].priority).toBe('high');
    });
  });

  describe('Priority updates', () => {
    it('should update task priority from medium to high', async () => {
      const task = await store.addTask('Task to update');
      const updatedTask = await store.updatePriority(task.id, 'high');
      
      expect(updatedTask.priority).toBe('high');
    });

    it('should update task priority from low to high', async () => {
      const task = await store.addTask('Low to high', 'low');
      const updatedTask = await store.updatePriority(task.id, 'high');
      
      expect(updatedTask.priority).toBe('high');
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
  });

  describe('Backward compatibility', () => {
    it('should handle tasks without priority field (from Lot 1)', async () => {
      // Simulate a task from Lot 1 without priority field
      const store2 = new Store(testStorePath);
      const oldTaskData = [
        {
          id: 'test-id-123',
          title: 'Old task without priority',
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
      expect(tasks[0].title).toBe('Old task without priority');
    });

    it('should handle multiple old tasks without priority field', async () => {
      const store2 = new Store(testStorePath);
      const oldTaskData = [
        {
          id: 'test-id-1',
          title: 'Old task 1',
          completed: false,
          createdAt: new Date().toISOString()
        },
        {
          id: 'test-id-2',
          title: 'Old task 2',
          completed: true,
          createdAt: new Date().toISOString()
        }
      ];
      
      await fs.writeFile(testStorePath, JSON.stringify(oldTaskData, null, 2), 'utf-8');
      
      const tasks = await store2.getTasks();
      expect(tasks).toHaveLength(2);
      expect(tasks[0].priority).toBe('medium');
      expect(tasks[1].priority).toBe('medium');
    });
  });

  describe('Priority constraint validation', () => {
    it('should validate priority values are exactly low, medium, or high', async () => {
      // Tasks should only have low, medium, or high as valid priorities
      const lowTask = await store.addTask('Low', 'low');
      const mediumTask = await store.addTask('Medium', 'medium');
      const highTask = await store.addTask('High', 'high');
      
      expect(['low', 'medium', 'high']).toContain(lowTask.priority);
      expect(['low', 'medium', 'high']).toContain(mediumTask.priority);
      expect(['low', 'medium', 'high']).toContain(highTask.priority);
    });
  });

  describe('Integration with other task properties', () => {
    it('should maintain priority alongside other task properties after update', async () => {
      const task = await store.addTask('Complete and update priority', 'low');
      
      // Complete the task
      await store.completeTask(task.id);
      
      // Update priority
      const updatedTask = await store.updatePriority(task.id, 'high');
      
      expect(updatedTask.priority).toBe('high');
      expect(updatedTask.completed).toBe(true);
      expect(updatedTask.title).toBe('Complete and update priority');
    });

    it('should preserve priority when patching task', async () => {
      const task = await store.addTask('Patch test', 'high');
      
      const patchedTask = await store.patchTask(task.id, {
        title: 'Patched title'
      });
      
      expect(patchedTask.priority).toBe('high');
      expect(patchedTask.title).toBe('Patched title');
    });

    it('should update priority when patching with priority field', async () => {
      const task = await store.addTask('Patch with priority', 'low');
      
      const patchedTask = await store.patchTask(task.id, {
        priority: 'high'
      });
      
      expect(patchedTask.priority).toBe('high');
    });
  });
});
