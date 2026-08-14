export type Priority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string; // ISO 8601 date string
  priority: Priority;
}

export function createTask(title: string, priority: Priority = 'medium'): Task {
  return {
    id: generateId(),
    title,
    completed: false,
    createdAt: new Date().toISOString(),
    priority
  };
}

function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}
