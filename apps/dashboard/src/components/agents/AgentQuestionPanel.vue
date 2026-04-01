<script setup lang="ts">
import { ref, computed, nextTick, onMounted, watch } from "vue";
import type { AgentQuestion } from "@bees/shared";
import { useWorkflowsStore } from "../../stores/workflows";

const props = defineProps<{
  taskId: string;
  workflowId: string;
}>();

const store = useWorkflowsStore();
const answerText = ref("");
const submitting = ref(false);
const chatContainer = ref<HTMLElement | null>(null);

const questions = computed(() => store.questions.get(props.taskId) ?? []);

const unansweredQuestion = computed(() =>
  questions.value.find((q) => q.answer === null)
);

onMounted(() => {
  store.fetchQuestions(props.taskId);
});

watch(
  () => questions.value.length,
  async () => {
    await nextTick();
    scrollToBottom();
  }
);

function scrollToBottom() {
  if (chatContainer.value) {
    chatContainer.value.scrollTop = chatContainer.value.scrollHeight;
  }
}

async function submitAnswer() {
  if (!unansweredQuestion.value || !answerText.value.trim()) return;
  submitting.value = true;
  try {
    await store.answerQuestion(
      props.taskId,
      unansweredQuestion.value.id,
      answerText.value.trim()
    );
    answerText.value = "";
  } finally {
    submitting.value = false;
  }
}

function isCodeQuestion(text: string): boolean {
  const codeIndicators = ["```", "code", "function", "class ", "import ", "const ", "let ", "var "];
  return codeIndicators.some((ind) => text.toLowerCase().includes(ind));
}
</script>

<template>
  <div class="mt-3 border border-warning/30 bg-warning/5 rounded-xl p-4">
    <div class="flex items-center gap-2 mb-3">
      <div class="w-2 h-2 rounded-full bg-warning animate-pulse" />
      <span class="text-sm font-medium text-text">Agent Questions</span>
      <span class="text-xs text-text-muted">({{ questions.length }})</span>
    </div>

    <div
      ref="chatContainer"
      class="max-h-80 overflow-y-auto space-y-3 mb-3"
    >
      <template v-for="q in questions" :key="q.id">
        <!-- Question bubble (left, gray) -->
        <div class="flex justify-start">
          <div
            class="max-w-[80%] px-3 py-2 rounded-xl rounded-bl-sm bg-surface-hover border border-border text-text text-sm"
            :class="{ 'font-mono text-xs': isCodeQuestion(q.question) }"
          >
            <div class="text-xs text-text-muted mb-1">Agent asked</div>
            <div class="whitespace-pre-wrap">{{ q.question }}</div>
            <div class="text-xs text-text-muted mt-1">
              {{ new Date(q.createdAt).toLocaleTimeString() }}
            </div>
          </div>
        </div>

        <!-- Answer bubble (right, lime) -->
        <div v-if="q.answer" class="flex justify-end">
          <div
            class="max-w-[80%] px-3 py-2 rounded-xl rounded-br-sm bg-primary/15 border border-primary/30 text-text text-sm"
            :class="{ 'font-mono text-xs': isCodeQuestion(q.answer) }"
          >
            <div class="text-xs text-primary mb-1">You answered</div>
            <div class="whitespace-pre-wrap">{{ q.answer }}</div>
            <div v-if="q.answeredAt" class="text-xs text-text-muted mt-1">
              {{ new Date(q.answeredAt).toLocaleTimeString() }}
            </div>
          </div>
        </div>
      </template>
    </div>

    <!-- Answer input for unanswered question -->
    <div v-if="unansweredQuestion" class="space-y-2">
      <textarea
        v-model="answerText"
        :placeholder="`Answer the agent's question...`"
        rows="3"
        class="w-full px-3 py-2 bg-background border border-border rounded-lg text-text text-sm placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors resize-none"
        :class="{ 'font-mono text-xs': isCodeQuestion(unansweredQuestion.question) }"
        @keydown.meta.enter="submitAnswer"
        @keydown.ctrl.enter="submitAnswer"
      />
      <div class="flex items-center justify-between">
        <span class="text-xs text-text-muted">Cmd+Enter to send</span>
        <button
          :disabled="submitting || !answerText.trim()"
          class="px-4 py-2 bg-primary text-background font-semibold text-sm rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50"
          @click="submitAnswer"
        >
          {{ submitting ? "Sending..." : "Send Answer" }}
        </button>
      </div>
    </div>

    <div
      v-else-if="questions.length > 0"
      class="text-xs text-text-muted text-center py-1"
    >
      All questions answered
    </div>
  </div>
</template>
