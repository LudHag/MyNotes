<script setup lang="ts">
import { ref } from "vue";
import { saveCredentials } from "../services/credentials";
import { TaddyApiError, validateCredentials } from "../services/taddy";
import type { TaddyCredentials } from "../types";

const emit = defineEmits<{
  saved: [credentials: TaddyCredentials];
}>();

const userId = ref("");
const apiKey = ref("");
const error = ref<string | null>(null);
const loading = ref(false);

async function onSubmit() {
  error.value = null;
  const credentials: TaddyCredentials = {
    userId: userId.value.trim(),
    apiKey: apiKey.value.trim(),
  };
  if (!credentials.userId || !credentials.apiKey) {
    error.value = "Enter both your Taddy user ID and API key.";
    return;
  }

  loading.value = true;
  try {
    await validateCredentials(credentials);
    saveCredentials(credentials);
    emit("saved", credentials);
  } catch (e) {
    if (e instanceof TaddyApiError) {
      error.value = e.message;
    } else {
      error.value =
        "Could not verify credentials. Check your network and try again.";
    }
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="panel credentials">
    <h1>Podcast search</h1>
    <p class="lede">
      Connect your free
      <a
        href="https://taddy.org/developers"
        target="_blank"
        rel="noopener noreferrer"
        >Taddy</a
      >
      API credentials. They stay in this browser’s local storage only.
    </p>
    <form class="stack" @submit.prevent="onSubmit">
      <label>
        <span>Taddy user ID</span>
        <input
          v-model="userId"
          type="text"
          autocomplete="off"
          :disabled="loading"
        />
      </label>
      <label>
        <span>API key</span>
        <input
          v-model="apiKey"
          type="password"
          autocomplete="off"
          :disabled="loading"
        />
      </label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button type="submit" class="primary" :disabled="loading">
        {{ loading ? "Checking…" : "Save and continue" }}
      </button>
    </form>
  </div>
</template>
