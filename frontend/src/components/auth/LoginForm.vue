<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const auth = useAuthStore()
const router = useRouter()
const ui = useUiStore()

const userId = ref('')
const password = ref('')
const submitting = ref(false)

async function onSubmit(): Promise<void> {
  if (submitting.value) return
  submitting.value = true
  try {
    await auth.login(userId.value, password.value)
    // 데모 단순화: 로그인 후에는 항상 /chat 으로 이동.
    // (next query 분기는 사용하지 않는다.)
    await router.replace('/chat')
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
      v-model="userId"
      label="아이디"
      type="userId"
      autocomplete="userId"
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
