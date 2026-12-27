<script setup lang="ts">
import type { SearchHistoryItem } from "../services/searchHistory";
import { formatCacheAge } from "../utils/format";

defineProps<{
  items: SearchHistoryItem[];
  disabled?: boolean;
}>();

const emit = defineEmits<{
  select: [item: SearchHistoryItem];
  remove: [id: string];
}>();

function contentLabel(
  contentType: SearchHistoryItem["form"]["contentType"],
): string {
  return contentType === "PODCASTEPISODE" ? "Episodes" : "Podcasts";
}
</script>

<template>
  <div class="history stack">
    <h2>History</h2>
    <p v-if="items.length === 0" class="meta">No searches yet.</p>
    <ul v-else class="history-list">
      <li v-for="item in items" :key="item.id" class="history-item">
        <button
          type="button"
          class="history-select"
          :disabled="disabled"
          @click="emit('select', item)"
        >
          <span class="history-term">{{ item.form.term }}</span>
          <span class="history-sub">
            {{ contentLabel(item.form.contentType) }} ·
            {{ formatCacheAge(item.searchedAt) }}
          </span>
        </button>
        <button
          type="button"
          class="ghost history-remove"
          :disabled="disabled"
          :aria-label="`Remove ${item.form.term} from history`"
          @click.stop="emit('remove', item.id)"
        >
          Remove
        </button>
      </li>
    </ul>
  </div>
</template>
