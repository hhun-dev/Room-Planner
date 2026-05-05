<script setup lang="ts">
import LoginForm from '@/components/auth/LoginForm.vue'
</script>

<template>
  <v-main>
    <v-container
      class="d-flex align-center justify-center"
      style="min-height: 100vh"
    >
      <v-card
        class="pa-8"
        rounded="lg"
        border
        width="100%"
        max-width="420"
      >
        <h1
          class="text-h5 font-weight-bold mb-2"
          tabindex="-1"
        >
          Room Planner
        </h1>
        <p class="text-body-2 text-medium-emphasis mb-6">
          방문해주셔서 감사합니다. 
        </p>
        <LoginForm />
      </v-card>
    </v-container>
  </v-main>
</template>
