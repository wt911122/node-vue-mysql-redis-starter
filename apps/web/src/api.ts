import axios from "axios";

export type Todo = {
  id: number;
  title: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AuthUser = {
  id: number;
  account: string;
  createdAt?: string;
};

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "/api",
  timeout: 10000,
  withCredentials: true,
});

export async function fetchTodos() {
  const response = await apiClient.get<{ data: Todo[]; source: string }>("/v1/todos");
  return response.data;
}

export async function createTodo(title: string) {
  const response = await apiClient.post<{ data: Todo }>("/v1/todos", { title });
  return response.data.data;
}

export async function updateTodo(todo: Todo) {
  const response = await apiClient.put<{ data: Todo }>(`/v1/todos/${todo.id}`, {
    title: todo.title,
    completed: todo.completed,
  });
  return response.data.data;
}

export async function deleteTodo(id: number) {
  await apiClient.delete(`/v1/todos/${id}`);
}

export async function register(account: string, password: string) {
  const response = await apiClient.post<{ data: AuthUser }>("/v1/auth/register", {
    account,
    password,
  });
  return response.data.data;
}

export async function login(account: string, password: string) {
  const response = await apiClient.post<{ data: AuthUser }>("/v1/auth/login", {
    account,
    password,
  });
  return response.data.data;
}

export async function logout() {
  await apiClient.post("/v1/auth/logout");
}

export async function getMe() {
  const response = await apiClient.get<{ data: AuthUser }>("/v1/auth/me");
  return response.data.data;
}
