import Fastify from 'fastify';
import { Store } from './store.js';
import { Task, Priority } from './task.js';

export function createServer(storeFilePath: string = './tasks.json') {
  const fastify = Fastify({
    logger: true
  });

  const store = new Store(storeFilePath);

  // GET /tasks - Retrieve all tasks
  fastify.get<{ Reply: Task[] }>('/tasks', async () => {
    const tasks = await store.getTasks();
    return tasks;
  });

  // POST /tasks - Create a new task
  fastify.post<{
    Body: { title: string; priority?: Priority };
    Reply: Task;
  }>('/tasks', async (request, reply) => {
    const { title, priority } = request.body;
    
    if (!title || typeof title !== 'string') {
      reply.status(400);
      throw new Error('Title is required and must be a string');
    }

    const task = await store.addTask(title, priority);
    reply.status(201);
    return task;
  });

  // DELETE /tasks/:id - Delete a task
  fastify.delete<{
    Params: { id: string };
  }>('/tasks/:id', async (request, reply) => {
    const { id } = request.params;
    
    try {
      await store.deleteTask(id);
      reply.status(204);
      return null;
    } catch (error) {
      reply.status(404);
      throw new Error(`Task with id ${id} not found`);
    }
  });

  // PUT /tasks/:id - Replace a task (complete it)
  fastify.put<{
    Params: { id: string };
    Body: { completed: boolean };
    Reply: Task;
  }>('/tasks/:id', async (request, reply) => {
    const { id } = request.params;
    const { completed } = request.body;
    
    if (typeof completed !== 'boolean') {
      reply.status(400);
      throw new Error('completed field is required and must be a boolean');
    }

    try {
      const task = await store.patchTask(id, { completed });
      return task;
    } catch (error) {
      reply.status(404);
      throw new Error(`Task with id ${id} not found`);
    }
  });

  // PATCH /tasks/:id - Partially update a task
  fastify.patch<{
    Params: { id: string };
    Body: Partial<{ title: string; completed: boolean; priority: Priority }>;
    Reply: Task;
  }>('/tasks/:id', async (request, reply) => {
    const { id } = request.params;
    const patch = request.body;

    if (Object.keys(patch).length === 0) {
      reply.status(400);
      throw new Error('At least one field must be provided for update');
    }

    try {
      const task = await store.patchTask(id, patch);
      return task;
    } catch (error) {
      reply.status(404);
      throw new Error(`Task with id ${id} not found`);
    }
  });

  // Error handler
  fastify.setErrorHandler((error, _request, reply) => {
    if (reply.statusCode === 404) {
      reply.status(404).send({ error: error.message });
    } else if (reply.statusCode === 400) {
      reply.status(400).send({ error: error.message });
    } else {
      reply.status(500).send({ error: error.message || 'Internal server error' });
    }
  });

  return fastify;
}
