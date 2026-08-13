export interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string; // ISO 8601 date string
  priority: number; // Priority level for the task
}

export function createTask(title: string, priority: number = 0): Task {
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
