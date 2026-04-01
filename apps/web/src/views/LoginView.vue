<script setup lang="ts">
import { reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { login, register } from "../api";
import { authFormSchema } from "../validators/auth";

const router = useRouter();
const mode = ref<"login" | "register">("login");
const loading = ref(false);
const submitError = ref("");
const form = reactive({
  account: "",
  password: "",
});
const fieldErrors = reactive({
  account: "",
  password: "",
});

function clearErrors() {
  fieldErrors.account = "";
  fieldErrors.password = "";
  submitError.value = "";
}

async function handleSubmit() {
  clearErrors();
  const parsed = authFormSchema.safeParse(form);
  if (!parsed.success) {
    const flattened = parsed.error.flatten().fieldErrors;
    fieldErrors.account = flattened.account?.[0] ?? "";
    fieldErrors.password = flattened.password?.[0] ?? "";
    return;
  }

  loading.value = true;
  try {
    if (mode.value === "login") {
      await login(form.account, form.password);
    } else {
      await register(form.account, form.password);
    }
    await router.replace("/");
  } catch {
    submitError.value = "Authentication failed";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="min-h-screen bg-slate-950 text-slate-100">
    <section class="mx-auto flex min-h-screen max-w-md items-center px-4 py-10">
      <div class="w-full rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-fuchsia-950/30">
        <h1 class="mb-1 text-2xl font-semibold tracking-tight">
          {{ mode === "login" ? "Welcome back" : "Create account" }}
        </h1>
        <p class="mb-6 text-sm text-slate-400">
          {{ mode === "login" ? "Sign in to continue." : "Register to start managing todos." }}
        </p>

        <div class="space-y-4">
          <div>
            <label class="mb-1 block text-sm text-slate-300">Account</label>
            <input
              v-model="form.account"
              class="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 outline-none ring-fuchsia-500 focus:ring-2"
              placeholder="at least 3 characters"
            />
            <p v-if="fieldErrors.account" class="mt-1 text-xs text-rose-400">{{ fieldErrors.account }}</p>
          </div>

          <div>
            <label class="mb-1 block text-sm text-slate-300">Password</label>
            <input
              v-model="form.password"
              type="password"
              class="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 outline-none ring-fuchsia-500 focus:ring-2"
              placeholder="6-100 characters"
            />
            <p v-if="fieldErrors.password" class="mt-1 text-xs text-rose-400">{{ fieldErrors.password }}</p>
          </div>
        </div>

        <p v-if="submitError" class="mt-4 text-sm text-rose-400">{{ submitError }}</p>

        <button
          :disabled="loading"
          class="mt-5 w-full rounded-lg bg-fuchsia-600 px-4 py-2.5 font-medium hover:bg-fuchsia-500 disabled:cursor-not-allowed disabled:opacity-60"
          @click="handleSubmit"
        >
          {{ loading ? "Please wait..." : mode === "login" ? "Login" : "Register" }}
        </button>

        <button
          class="mt-3 w-full text-sm text-fuchsia-300 hover:text-fuchsia-200"
          @click="mode = mode === 'login' ? 'register' : 'login'"
        >
          {{ mode === "login" ? "Need an account? Register" : "Have an account? Login" }}
        </button>
      </div>
    </section>
  </main>
</template>
