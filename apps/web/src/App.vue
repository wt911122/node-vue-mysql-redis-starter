<script setup lang="ts">
import { onMounted, ref } from "vue";
import { createTodo, deleteTodo, fetchTodos, updateTodo, type Todo } from "./api";

const todos = ref<Todo[]>([]);
const title = ref("");
const loading = ref(false);
const source = ref("");

async function loadTodos() {
  loading.value = true;
  try {
    const result = await fetchTodos();
    todos.value = result.data;
    source.value = result.source;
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

onMounted(loadTodos);
</script>

<template>
  <main class="container">
    <h1>Todo Dashboard</h1>
    <p class="hint">Data source: {{ source || "unknown" }}</p>

    <div class="create-row">
      <input v-model="title" placeholder="Add a todo item" />
      <button @click="handleCreate">Create</button>
    </div>

    <p v-if="loading">Loading...</p>
    <ul v-else class="list">
      <li v-for="todo in todos" :key="todo.id">
        <label>
          <input
            type="checkbox"
            :checked="todo.completed"
            @change="toggleCompleted(todo)"
          />
          <span :class="{ done: todo.completed }">{{ todo.title }}</span>
        </label>
        <button class="delete" @click="removeTodo(todo.id)">Delete</button>
      </li>
    </ul>
  </main>
</template>

<style scoped>
.container {
  max-width: 760px;
  margin: 0 auto;
  padding: 24px;
  font-family: Arial, sans-serif;
}
.hint {
  color: #666;
}
.create-row {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}
.create-row input {
  flex: 1;
  padding: 8px;
}
.create-row button,
.delete {
  padding: 8px 12px;
  cursor: pointer;
}
.list {
  list-style: none;
  padding: 0;
}
.list li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 10px 12px;
  margin-bottom: 8px;
}
.done {
  text-decoration: line-through;
  color: #888;
}
</style>
