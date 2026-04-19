<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<template>
  <v-main>
    <v-container
      class="d-flex align-center justify-center"
      style="min-height: 80vh"
    >
      <div class="text-center">
        <h1
          class="text-h1 font-weight-bold mb-4"
          tabindex="-1"
        >
          404
        </h1>
        <p class="text-body-1 text-medium-emphasis mb-6">
          페이지를 찾을 수 없습니다.
        </p>
        <v-btn
          color="primary"
          prepend-icon="mdi-home"
          @click="() => router.replace('/')"
        >
          홈으로
        </v-btn>
      </div>
    </v-container>
  </v-main>
</template>
