<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const ui = useUiStore()

const email = ref('demo@example.com')
const password = ref('')
const submitting = ref(false)

async function onSubmit(): Promise<void> {
  if (submitting.value) return
  submitting.value = true
  try {
    await auth.login(email.value, password.value)
    const next = typeof route.query.next === 'string' ? route.query.next : '/chat'
    await router.replace(next)
  } catch (e) {
    ui.pushToast({ message: e instanceof Error ? e.message : '로그인 실패', type: 'error' })
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <v-form @submit.prevent="onSubmit">
    <v-text-field
      v-model="email"
      label="이메일"
      type="email"
      autocomplete="email"
      prepend-inner-icon="mdi-email-outline"
      class="mb-2"
    />
    <v-text-field
      v-model="password"
      label="비밀번호"
      type="password"
      autocomplete="current-password"
      prepend-inner-icon="mdi-lock-outline"
      class="mb-4"
    />
    <v-btn
      type="submit"
      color="primary"
      block
      size="large"
      :loading="submitting"
      prepend-icon="mdi-login"
    >
      로그인
    </v-btn>
  </v-form>
</template>
