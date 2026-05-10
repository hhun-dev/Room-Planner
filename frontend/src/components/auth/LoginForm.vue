<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import type { ApiError } from '@/types/common'

const auth = useAuthStore()
const router = useRouter()
const ui = useUiStore()

const userId = ref('')
const password = ref('')
const submitting = ref(false)

function isApiError(e: unknown): e is ApiError {
  return typeof e === 'object' && e !== null && 'status' in e && typeof (e as { status: unknown }).status === 'number'
}

function loginErrorMessage(e: unknown): string {
  if (!isApiError(e)) return '로그인 실패'
  if (e.status === 401) return '아이디 또는 비밀번호를 확인해주세요.'
  if (e.status === 423) return '계정이 잠겼습니다. 관리자에게 문의하세요.'
  return '로그인 실패'
}

async function onSubmit(): Promise<void> {
  if (submitting.value) return
  submitting.value = true
  try {
    await auth.login(userId.value, password.value)
    // 데모 단순화: 로그인 후에는 항상 /chat 으로 이동.
    // (next query 분기는 사용하지 않는다.)
    await router.replace('/chat')
  } catch (e) {
    ui.pushToast({ message: loginErrorMessage(e), type: 'error' })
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
