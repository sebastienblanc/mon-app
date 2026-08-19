import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { parseArgs, executeCommand } from '../src/cli.js';
import { Store } from '../src/store.js';
import { promises as fs } from 'fs';
import { join } from 'path';

const testStorePath = join(__dirname, 'cli-test-tasks.json');

describe('CLI', () => {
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

  describe('parseArgs', () => {
    it('should parse add command with title', async () => {
      const command = await parseArgs(['node', 'cli.js', 'add', 'Buy milk']);
      expect(command).toEqual({
        action: 'add',
        title: 'Buy milk'
      });
    });

    it('should parse add command with multi-word title', async () => {
      const command = await parseArgs(['node', 'cli.js', 'add', 'Buy', 'milk', 'and', 'eggs']);
      expect(command).toEqual({
        action: 'add',
        title: 'Buy milk and eggs'
      });
    });

    it('should parse complete command', async () => {
      const command = await parseArgs(['node', 'cli.js', 'complete', 'task-123']);
      expect(command).toEqual({
        action: 'complete',
        taskId: 'task-123'
      });
    });

    it('should parse delete command', async () => {
      const command = await parseArgs(['node', 'cli.js', 'delete', 'task-456']);
      expect(command).toEqual({
        action: 'delete',
        taskId: 'task-456'
      });
    });

    it('should parse list command', async () => {
      const command = await parseArgs(['node', 'cli.js', 'list']);
      expect(command).toEqual({
        action: 'list'
      });
    });

    it('should return null for invalid commands', async () => {
      const command = await parseArgs(['node', 'cli.js']);
      expect(command).toBeNull();
    });

    it('should return null for incomplete add command', async () => {
      const command = await parseArgs(['node', 'cli.js', 'add']);
      expect(command).toBeNull();
    });

    it('should return null for incomplete complete command', async () => {
      const command = await parseArgs(['node', 'cli.js', 'complete']);
      expect(command).toBeNull();
    });

    it('should return null for incomplete delete command', async () => {
      const command = await parseArgs(['node', 'cli.js', 'delete']);
      expect(command).toBeNull();
    });

    it('should return null for unknown action', async () => {
      const command = await parseArgs(['node', 'cli.js', 'unknown']);
      expect(command).toBeNull();
    });
  });

  describe('executeCommand', () => {
    it('should execute add command', async () => {
      const command = { action: 'add' as const, title: 'Test task' };
      const result = await executeCommand(store, command);
      
      expect(result).toMatch(/Task added: .+ - Test task/);

      // Verify task was actually added
      const tasks = await store.getTasks();
      expect(tasks).toHaveLength(1);
      expect(tasks[0].title).toBe('Test task');
      expect(tasks[0].completed).toBe(false);
    });

    it('should execute complete command', async () => {
      const task = await store.addTask('Task to complete');
      const command = { action: 'complete' as const, taskId: task.id };
      const result = await executeCommand(store, command);
      
      expect(result).toMatch(/Task completed: .+ - Task to complete/);

      // Verify task was actually completed
      const tasks = await store.getTasks();
      expect(tasks[0].completed).toBe(true);
    });

    it('should execute delete command', async () => {
      const task = await store.addTask('Task to delete');
      const command = { action: 'delete' as const, taskId: task.id };
      const result = await executeCommand(store, command);
      
      expect(result).toBe(`Task deleted: ${task.id}`);

      // Verify task was actually deleted
      const tasks = await store.getTasks();
      expect(tasks).toHaveLength(0);
    });

    it('should execute list command with no tasks', async () => {
      const command = { action: 'list' as const };
      const result = await executeCommand(store, command);
      
      expect(result).toBe('No tasks found');
    });

    it('should execute list command with tasks', async () => {
      const task1 = await store.addTask('Buy milk');
      const task2 = await store.addTask('Walk dog');
      await store.completeTask(task1.id);

      const command = { action: 'list' as const };
      const result = await executeCommand(store, command);
      
      expect(result).toContain(`${task1.id} - Buy milk [✓]`);
      expect(result).toContain(`${task2.id} - Walk dog [ ]`);
    });

    it('should throw error when adding without title', async () => {
      const command = { action: 'add' as const };
      await expect(executeCommand(store, command)).rejects.toThrow('Title is required');
    });

    it('should throw error when completing non-existent task', async () => {
      const command = { action: 'complete' as const, taskId: 'non-existent-id' };
      await expect(executeCommand(store, command)).rejects.toThrow(
        'Command execution failed: Task with id non-existent-id not found'
      );
    });

    it('should throw error when deleting non-existent task', async () => {
      const command = { action: 'delete' as const, taskId: 'non-existent-id' };
      await expect(executeCommand(store, command)).rejects.toThrow(
        'Command execution failed: Task with id non-existent-id not found'
      );
    });

    it('should throw error when completing without taskId', async () => {
      const command = { action: 'complete' as const };
      await expect(executeCommand(store, command)).rejects.toThrow('Task ID is required');
    });

    it('should throw error when deleting without taskId', async () => {
      const command = { action: 'delete' as const };
      await expect(executeCommand(store, command)).rejects.toThrow('Task ID is required');
    });
  });

  describe('Integration tests', () => {
    it('should add, list, complete, and delete a task', async () => {
      // Add
      const addCmd = { action: 'add' as const, title: 'Complete workflow test' };
      const addResult = await executeCommand(store, addCmd);
      const taskId = addResult.match(/Task added: (.+) -/)?.[1];
      expect(taskId).toBeDefined();

      // List - should show incomplete task
      const listCmd = { action: 'list' as const };
      let listResult = await executeCommand(store, listCmd);
      expect(listResult).toContain('[ ]');

      // Complete
      const completeCmd = { action: 'complete' as const, taskId: taskId! };
      await executeCommand(store, completeCmd);

      // List - should show completed task
      listResult = await executeCommand(store, listCmd);
      expect(listResult).toContain('[✓]');

      // Delete
      const deleteCmd = { action: 'delete' as const, taskId: taskId! };
      await executeCommand(store, deleteCmd);

      // List - should be empty
      listResult = await executeCommand(store, listCmd);
      expect(listResult).toBe('No tasks found');
    });
  });
});
