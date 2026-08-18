import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createServer } from '../src/server.js';
import { promises as fs } from 'fs';
import { join } from 'path';

const testStorePath = join(__dirname, 'server-test-tasks.json');

describe('Fastify Server', () => {
  let fastify: any;

  beforeEach(async () => {
    fastify = createServer(testStorePath);
  });

  afterEach(async () => {
    try {
      await fastify.close();
    } catch {
      // Server might not be running
    }
    try {
      await fs.unlink(testStorePath);
    } catch {
      // File might not exist
    }
  });

  describe('GET /tasks', () => {
    it('should return empty array when no tasks exist', async () => {
      const response = await fastify.inject({
        method: 'GET',
        url: '/tasks'
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body).toEqual([]);
    });

    it('should return all tasks', async () => {
      // First add some tasks
      await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'Task 1' }
      });

      await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'Task 2' }
      });

      const response = await fastify.inject({
        method: 'GET',
        url: '/tasks'
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body).toHaveLength(2);
      expect(body[0].title).toBe('Task 1');
      expect(body[1].title).toBe('Task 2');
      expect(body[0].completed).toBe(false);
      expect(body[0].priority).toBe('medium');
    });
  });

  describe('POST /tasks', () => {
    it('should create a new task', async () => {
      const response = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'New task' }
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.title).toBe('New task');
      expect(body.completed).toBe(false);
      expect(body.id).toBeDefined();
      expect(body.createdAt).toBeDefined();
      expect(body.priority).toBe('medium');
    });

    it('should create a task with custom priority', async () => {
      const response = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'High priority task', priority: 'high' }
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.priority).toBe('high');
    });

    it('should persist task to store', async () => {
      const createResponse = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'Persisted task' }
      });

      expect(createResponse.statusCode).toBe(201);
      const createdTask = JSON.parse(createResponse.body);

      const getResponse = await fastify.inject({
        method: 'GET',
        url: '/tasks'
      });

      expect(getResponse.statusCode).toBe(200);
      const tasks = JSON.parse(getResponse.body);
      expect(tasks).toHaveLength(1);
      expect(tasks[0].id).toBe(createdTask.id);
      expect(tasks[0].title).toBe('Persisted task');
    });

    it('should reject request without title', async () => {
      const response = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { priority: 'high' }
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toContain('Title is required');
    });

    it('should reject request with empty title', async () => {
      const response = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: '' }
      });

      expect(response.statusCode).toBe(400);
    });

    it('should reject request with non-string title', async () => {
      const response = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 123 }
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('DELETE /tasks/:id', () => {
    it('should delete a task', async () => {
      // Create a task
      const createResponse = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'Task to delete' }
      });

      const task = JSON.parse(createResponse.body);

      // Delete it
      const deleteResponse = await fastify.inject({
        method: 'DELETE',
        url: `/tasks/${task.id}`
      });

      expect(deleteResponse.statusCode).toBe(204);

      // Verify it's gone
      const getResponse = await fastify.inject({
        method: 'GET',
        url: '/tasks'
      });

      const tasks = JSON.parse(getResponse.body);
      expect(tasks).toHaveLength(0);
    });

    it('should return 404 for non-existent task', async () => {
      const response = await fastify.inject({
        method: 'DELETE',
        url: '/tasks/non-existent-id'
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.error).toContain('not found');
    });

    it('should delete only the specified task', async () => {
      // Create two tasks
      const create1 = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'Task 1' }
      });

      const create2 = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'Task 2' }
      });

      const task1 = JSON.parse(create1.body);
      const task2 = JSON.parse(create2.body);

      // Delete task 1
      await fastify.inject({
        method: 'DELETE',
        url: `/tasks/${task1.id}`
      });

      // Verify task 2 still exists
      const getResponse = await fastify.inject({
        method: 'GET',
        url: '/tasks'
      });

      const tasks = JSON.parse(getResponse.body);
      expect(tasks).toHaveLength(1);
      expect(tasks[0].id).toBe(task2.id);
    });
  });

  describe('PUT /tasks/:id', () => {
    it('should mark a task as completed', async () => {
      // Create a task
      const createResponse = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'Task to complete' }
      });

      const task = JSON.parse(createResponse.body);

      // Update it
      const putResponse = await fastify.inject({
        method: 'PUT',
        url: `/tasks/${task.id}`,
        payload: { completed: true }
      });

      expect(putResponse.statusCode).toBe(200);
      const updatedTask = JSON.parse(putResponse.body);
      expect(updatedTask.completed).toBe(true);
      expect(updatedTask.id).toBe(task.id);
    });

    it('should mark a task as incomplete', async () => {
      // Create and complete a task
      const createResponse = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'Task' }
      });

      const task = JSON.parse(createResponse.body);

      await fastify.inject({
        method: 'PUT',
        url: `/tasks/${task.id}`,
        payload: { completed: true }
      });

      // Mark as incomplete
      const putResponse = await fastify.inject({
        method: 'PUT',
        url: `/tasks/${task.id}`,
        payload: { completed: false }
      });

      expect(putResponse.statusCode).toBe(200);
      const updatedTask = JSON.parse(putResponse.body);
      expect(updatedTask.completed).toBe(false);
    });

    it('should persist completion status', async () => {
      // Create a task
      const createResponse = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'Task' }
      });

      const task = JSON.parse(createResponse.body);

      // Complete it
      await fastify.inject({
        method: 'PUT',
        url: `/tasks/${task.id}`,
        payload: { completed: true }
      });

      // Verify persistence
      const getResponse = await fastify.inject({
        method: 'GET',
        url: '/tasks'
      });

      const tasks = JSON.parse(getResponse.body);
      expect(tasks[0].completed).toBe(true);
    });

    it('should return 404 for non-existent task', async () => {
      const response = await fastify.inject({
        method: 'PUT',
        url: '/tasks/non-existent-id',
        payload: { completed: true }
      });

      expect(response.statusCode).toBe(404);
    });

    it('should reject request without completed field', async () => {
      const createResponse = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'Task' }
      });

      const task = JSON.parse(createResponse.body);

      const putResponse = await fastify.inject({
        method: 'PUT',
        url: `/tasks/${task.id}`,
        payload: {}
      });

      expect(putResponse.statusCode).toBe(400);
    });

    it('should reject request with non-boolean completed', async () => {
      const createResponse = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'Task' }
      });

      const task = JSON.parse(createResponse.body);

      const putResponse = await fastify.inject({
        method: 'PUT',
        url: `/tasks/${task.id}`,
        payload: { completed: 'yes' }
      });

      expect(putResponse.statusCode).toBe(400);
    });
  });

  describe('PATCH /tasks/:id', () => {
    it('should update task title', async () => {
      // Create a task
      const createResponse = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'Original title' }
      });

      const task = JSON.parse(createResponse.body);

      // Patch it
      const patchResponse = await fastify.inject({
        method: 'PATCH',
        url: `/tasks/${task.id}`,
        payload: { title: 'New title' }
      });

      expect(patchResponse.statusCode).toBe(200);
      const updatedTask = JSON.parse(patchResponse.body);
      expect(updatedTask.title).toBe('New title');
      expect(updatedTask.id).toBe(task.id);
    });

    it('should update task completed status', async () => {
      // Create a task
      const createResponse = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'Task' }
      });

      const task = JSON.parse(createResponse.body);

      // Patch it
      const patchResponse = await fastify.inject({
        method: 'PATCH',
        url: `/tasks/${task.id}`,
        payload: { completed: true }
      });

      expect(patchResponse.statusCode).toBe(200);
      const updatedTask = JSON.parse(patchResponse.body);
      expect(updatedTask.completed).toBe(true);
    });

    it('should update task priority', async () => {
      // Create a task
      const createResponse = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'Task' }
      });

      const task = JSON.parse(createResponse.body);

      // Patch it
      const patchResponse = await fastify.inject({
        method: 'PATCH',
        url: `/tasks/${task.id}`,
        payload: { priority: 'high' }
      });

      expect(patchResponse.statusCode).toBe(200);
      const updatedTask = JSON.parse(patchResponse.body);
      expect(updatedTask.priority).toBe('high');
    });

    it('should update multiple fields at once', async () => {
      // Create a task
      const createResponse = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'Original' }
      });

      const task = JSON.parse(createResponse.body);

      // Patch multiple fields
      const patchResponse = await fastify.inject({
        method: 'PATCH',
        url: `/tasks/${task.id}`,
        payload: { title: 'Updated', completed: true, priority: 'low' }
      });

      expect(patchResponse.statusCode).toBe(200);
      const updatedTask = JSON.parse(patchResponse.body);
      expect(updatedTask.title).toBe('Updated');
      expect(updatedTask.completed).toBe(true);
      expect(updatedTask.priority).toBe('low');
    });

    it('should persist changes to store', async () => {
      // Create a task
      const createResponse = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'Task' }
      });

      const task = JSON.parse(createResponse.body);

      // Patch it
      await fastify.inject({
        method: 'PATCH',
        url: `/tasks/${task.id}`,
        payload: { title: 'Patched title' }
      });

      // Verify persistence
      const getResponse = await fastify.inject({
        method: 'GET',
        url: '/tasks'
      });

      const tasks = JSON.parse(getResponse.body);
      expect(tasks[0].title).toBe('Patched title');
    });

    it('should return 404 for non-existent task', async () => {
      const response = await fastify.inject({
        method: 'PATCH',
        url: '/tasks/non-existent-id',
        payload: { title: 'New title' }
      });

      expect(response.statusCode).toBe(404);
    });

    it('should reject empty patch', async () => {
      // Create a task
      const createResponse = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'Task' }
      });

      const task = JSON.parse(createResponse.body);

      // Try to patch with empty body
      const patchResponse = await fastify.inject({
        method: 'PATCH',
        url: `/tasks/${task.id}`,
        payload: {}
      });

      expect(patchResponse.statusCode).toBe(400);
    });
  });

  describe('Integration tests', () => {
    it('should handle complete workflow: create, list, update, complete, delete', async () => {
      // POST - Create task
      const createResponse = await fastify.inject({
        method: 'POST',
        url: '/tasks',
        payload: { title: 'Complete workflow test' }
      });
      expect(createResponse.statusCode).toBe(201);
      const task = JSON.parse(createResponse.body);

      // GET - List tasks
      let getResponse = await fastify.inject({
        method: 'GET',
        url: '/tasks'
      });
      expect(getResponse.statusCode).toBe(200);
      let tasks = JSON.parse(getResponse.body);
      expect(tasks).toHaveLength(1);
      expect(tasks[0].completed).toBe(false);

      // PATCH - Update priority
      const patchResponse = await fastify.inject({
        method: 'PATCH',
        url: `/tasks/${task.id}`,
        payload: { priority: 'high' }
      });
      expect(patchResponse.statusCode).toBe(200);

      // PUT - Complete task
      const putResponse = await fastify.inject({
        method: 'PUT',
        url: `/tasks/${task.id}`,
        payload: { completed: true }
      });
      expect(putResponse.statusCode).toBe(200);
      const completedTask = JSON.parse(putResponse.body);
      expect(completedTask.completed).toBe(true);

      // GET - Verify completed
      getResponse = await fastify.inject({
        method: 'GET',
        url: '/tasks'
      });
      tasks = JSON.parse(getResponse.body);
      expect(tasks[0].completed).toBe(true);

      // DELETE - Remove task
      const deleteResponse = await fastify.inject({
        method: 'DELETE',
        url: `/tasks/${task.id}`
      });
      expect(deleteResponse.statusCode).toBe(204);

      // GET - Verify deleted
      getResponse = await fastify.inject({
        method: 'GET',
        url: '/tasks'
      });
      tasks = JSON.parse(getResponse.body);
      expect(tasks).toHaveLength(0);
    });

    it('should handle multiple tasks correctly', async () => {
      // Create multiple tasks
      const ids = [];
      for (let i = 0; i < 3; i++) {
        const response = await fastify.inject({
          method: 'POST',
          url: '/tasks',
          payload: { title: `Task ${i + 1}` }
        });
        const task = JSON.parse(response.body);
        ids.push(task.id);
      }

      // List all
      let getResponse = await fastify.inject({
        method: 'GET',
        url: '/tasks'
      });
      let tasks = JSON.parse(getResponse.body);
      expect(tasks).toHaveLength(3);

      // Complete first and third
      await fastify.inject({
        method: 'PUT',
        url: `/tasks/${ids[0]}`,
        payload: { completed: true }
      });

      await fastify.inject({
        method: 'PUT',
        url: `/tasks/${ids[2]}`,
        payload: { completed: true }
      });

      // Verify
      getResponse = await fastify.inject({
        method: 'GET',
        url: '/tasks'
      });
      tasks = JSON.parse(getResponse.body);
      expect(tasks[0].completed).toBe(true);
      expect(tasks[1].completed).toBe(false);
      expect(tasks[2].completed).toBe(true);

      // Delete middle task
      await fastify.inject({
        method: 'DELETE',
        url: `/tasks/${ids[1]}`
      });

      // Verify
      getResponse = await fastify.inject({
        method: 'GET',
        url: '/tasks'
      });
      tasks = JSON.parse(getResponse.body);
      expect(tasks).toHaveLength(2);
      expect(tasks[0].id).toBe(ids[0]);
      expect(tasks[1].id).toBe(ids[2]);
    });
  });
});
