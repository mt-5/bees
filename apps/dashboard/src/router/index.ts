import { createRouter, createWebHistory } from "vue-router";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", redirect: "/workflows" },
    {
      path: "/workflows",
      name: "workflows",
      component: () => import("../views/WorkflowListView.vue"),
    },
    {
      path: "/workflows/:id",
      name: "workflow-detail",
      component: () => import("../views/WorkflowDetailView.vue"),
      props: true,
    },
    {
      path: "/templates",
      name: "templates",
      component: () => import("../views/TemplatesView.vue"),
    },
  ],
});

export default router;
