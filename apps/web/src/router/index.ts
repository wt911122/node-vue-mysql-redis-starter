import { createRouter, createWebHistory } from "vue-router";
import { getMe } from "../api";
import LoginView from "../views/LoginView.vue";
import TodoView from "../views/TodoView.vue";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/login", name: "login", component: LoginView, meta: { guestOnly: true } },
    { path: "/", name: "todo", component: TodoView, meta: { requiresAuth: true } },
    { path: "/:pathMatch(.*)*", redirect: "/login" },
  ],
});

router.beforeEach(async (to) => {
  let authed = false;
  try {
    await getMe();
    authed = true;
  } catch {
    authed = false;
  }

  if (to.meta.requiresAuth && !authed) {
    console.log("redirecting to login");
    return { path: "/login", query: { redirect: to.fullPath } };
  }

  if (to.meta.guestOnly && authed) {
    return { path: "/" };
  }

  return true;
});

export default router;
