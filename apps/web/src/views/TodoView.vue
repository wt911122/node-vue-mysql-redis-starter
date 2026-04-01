<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import {
  createTodo,
  deleteTodo,
  fetchTodos,
  logout,
  updateTodo,
  type Todo,
} from "../api";

const router = useRouter();
const todos = ref<Todo[]>([]);
const title = ref("");
const loading = ref(false);
const source = ref("");
const todoError = ref("");

async function loadTodos() {
  todoError.value = "";
  loading.value = true;
  try {
    const result = await fetchTodos();
    todos.value = result.data;
    source.value = result.source;
  } catch {
    todoError.value = "Failed to load todos";
  } finally {
    loading.value = false;
  }
}

async function handleCreate() {
  const value = title.value.trim();
  if (!value) return;
  await createTodo(value);
  title.value = "";
  await loadTodos();
}

async function toggleCompleted(todo: Todo) {
  await updateTodo({ ...todo, completed: !todo.completed });
  await loadTodos();
}

async function removeTodo(id: number) {
  await deleteTodo(id);
  await loadTodos();
}

async function handleLogout() {
  await logout();
  await router.replace("/login");
}

onMounted(async () => {
  await loadTodos();
});
</script>

<template>
  <main class="min-h-screen bg-slate-950 text-slate-100">
    <section class="mx-auto max-w-3xl px-4 py-10">
      <div class="mb-8 flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight">Todo Dashboard</h1>
          <p class="text-xs text-slate-500">Data source: {{ source || "unknown" }}</p>
        </div>
        <button
          class="rounded-lg border border-slate-700 px-3 py-2 text-sm hover:bg-slate-800"
          @click="handleLogout"
        >
          Logout
        </button>
      </div>

      <div class="mb-4 flex gap-2">
        <input
          v-model="title"
          placeholder="Add a todo item"
          class="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 outline-none ring-fuchsia-500 focus:ring-2"
        />
        <button
          class="rounded-lg bg-fuchsia-600 px-4 py-2 font-medium hover:bg-fuchsia-500"
          @click="handleCreate"
        >
          Create
        </button>
      </div>

      <p v-if="todoError" class="mb-3 text-sm text-rose-400">{{ todoError }}</p>
      <p v-if="loading" class="text-slate-400">Loading...</p>

      <ul v-else class="space-y-2">
        <li
          v-for="todo in todos"
          :key="todo.id"
          class="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3"
        >
          <label class="flex items-center gap-3">
            <input
              type="checkbox"
              :checked="todo.completed"
              class="h-4 w-4 rounded border-slate-600 bg-slate-900"
              @change="toggleCompleted(todo)"
            />
            <span :class="todo.completed ? 'text-slate-500 line-through' : 'text-slate-100'">
              {{ todo.title }}
            </span>
          </label>
          <button
            class="rounded-md border border-rose-700 px-3 py-1.5 text-sm text-rose-300 hover:bg-rose-950/40"
            @click="removeTodo(todo.id)"
          >
            Delete
          </button>
        </li>
      </ul>
    </section>
  </main>
</template>
