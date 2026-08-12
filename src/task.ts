export interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string; // ISO 8601 date string
}

export function createTask(title: string): Task {
  return {
    id: generateId(),
    title,
    completed: false,
    createdAt: new Date().toISOString()
  };
}

function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}
