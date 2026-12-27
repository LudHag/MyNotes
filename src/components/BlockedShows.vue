<script setup lang="ts">
import { isSpamShowName, type BlockedShow } from "../services/blockedShows";

defineProps<{
  shows: BlockedShow[];
}>();

const emit = defineEmits<{
  unblock: [uuid: string];
}>();
</script>

<template>
  <details v-if="shows.length" class="blocked-shows">
    <summary>Blocked shows ({{ shows.length }})</summary>
    <ul class="blocked-list">
      <li v-for="show in shows" :key="show.uuid">
        <span>{{ show.name }}</span>
        <span v-if="isSpamShowName(show.name)" class="meta">Spam list</span>
        <button
          v-else
          type="button"
          class="ghost"
          :aria-label="`Unblock ${show.name}`"
          @click="emit('unblock', show.uuid)"
        >
          Unblock
        </button>
      </li>
    </ul>
  </details>
</template>
