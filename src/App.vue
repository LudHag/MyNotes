<script setup lang="ts">
import { ref, onMounted } from "vue";
import CredentialsForm from "./components/CredentialsForm.vue";
import SearchPage from "./components/SearchPage.vue";
import { clearCredentials, loadCredentials } from "./services/credentials";
import type { TaddyCredentials } from "./types";

const credentials = ref<TaddyCredentials | null>(null);
const authMessage = ref<string | null>(null);

onMounted(() => {
  credentials.value = loadCredentials();
});

function onSaved(value: TaddyCredentials) {
  authMessage.value = null;
  credentials.value = value;
}

function onChangeKey() {
  clearCredentials();
  credentials.value = null;
  authMessage.value = null;
}

function onAuthInvalid() {
  clearCredentials();
  credentials.value = null;
  authMessage.value =
    "Your Taddy API key is no longer valid. Enter credentials again.";
}
</script>

<template>
  <main class="app-shell">
    <p v-if="authMessage" class="banner error" role="alert">
      {{ authMessage }}
    </p>
    <CredentialsForm v-if="!credentials" @saved="onSaved" />
    <SearchPage
      v-else
      :credentials="credentials"
      @change-key="onChangeKey"
      @auth-invalid="onAuthInvalid"
    />
  </main>
</template>
