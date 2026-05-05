<script setup lang="ts">
import { ref } from 'vue'
import { useChatStore } from '@/stores/chat'
import { useUiStore } from '@/stores/ui'
import { useAuthStore } from '@/stores/auth'
import { SCENARIO_CATEGORIES } from '@/utils/scenarios'

// 면접관 데모용 floating 시나리오 패널.
// 처음에는 항상 펼침 상태로 마운트되고, 사용자가 닫으면 우측에 작은 launcher 버튼만 남는다.
// 질문을 클릭하면 default LLM(openai) 으로 즉시 chat.sendMessage 호출 → 자동 검색.

const chat = useChatStore()
const ui = useUiStore()
const auth = useAuthStore()

const open = ref(true)

async function onPick(question: string): Promise<void> {
  // 스트리밍 중이거나 일일 한도 초과면 무시. 사용자 행동과 동일한 가드.
  if (chat.isStreaming || auth.remainingCalls === 0) return
  try {
    await chat.sendMessage(question, 'openai')
  } catch (e) {
    ui.pushToast({ message: e instanceof Error ? e.message : '전송 실패', type: 'error' })
  }
}
</script>

<template>
  <!-- 펼침 상태: 우측 fixed 패널. v-card border + elevation 으로 본문 위에 떠 있음. -->
  <v-card
    v-if="open"
    class="scenario-floater"
    elevation="8"
    rounded="lg"
    border
    width="320"
    max-height="80vh"
  >
    <div class="d-flex align-center pa-3">
      <v-icon
        icon="mdi-clipboard-list-outline"
        class="me-2"
      />
      <div class="flex-grow-1">
        <div class="text-subtitle-2 font-weight-bold">
          시나리오 데모
        </div>
        <div class="text-caption text-medium-emphasis">
          클릭하면 즉시 질문이 시작됩니다
        </div>
      </div>
      <v-btn
        icon="mdi-close"
        variant="text"
        size="small"
        aria-label="시나리오 패널 닫기"
        @click="open = false"
      />
    </div>
    <v-divider />
    <div class="floater-scroll">
      <v-expansion-panels
        variant="accordion"
        multiple
      >
        <v-expansion-panel
          v-for="cat in SCENARIO_CATEGORIES"
          :key="cat.title"
        >
          <v-expansion-panel-title>
            <v-icon
              :icon="cat.icon"
              size="small"
              class="me-2"
            />
            <span class="text-body-2 font-weight-medium">{{ cat.title }}</span>
          </v-expansion-panel-title>
          <v-expansion-panel-text>
            <p class="text-caption text-medium-emphasis mb-2">
              {{ cat.description }}
            </p>
            <v-list
              density="compact"
              class="pa-0 bg-transparent"
            >
              <v-list-item
                v-for="q in cat.questions"
                :key="q"
                :disabled="chat.isStreaming || auth.remainingCalls === 0"
                rounded="md"
                class="text-body-2 mb-1"
                @click="onPick(q)"
              >
                <template #prepend>
                  <v-icon
                    icon="mdi-send-outline"
                    size="small"
                  />
                </template>
                {{ q }}
              </v-list-item>
            </v-list>
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>
    </div>
  </v-card>

  <!-- 접힘 상태: 우측 fixed launcher 버튼. 클릭하면 다시 패널이 열린다. -->
  <v-btn
    v-else
    icon="mdi-clipboard-list-outline"
    color="primary"
    class="scenario-launcher"
    elevation="6"
    aria-label="시나리오 패널 열기"
    @click="open = true"
  />
</template>

<style scoped>
/* 채팅 본문 위에 떠 있는 fixed 패널. v-app 의 v-main padding 을 고려해 top 80px. */
.scenario-floater {
  position: fixed;
  top: 80px;
  right: 16px;
  z-index: 1004;
  display: flex;
  flex-direction: column;
}
.floater-scroll {
  overflow-y: auto;
  /* header(약 64px) + divider 빼고 남은 영역만 스크롤. */
  max-height: calc(80vh - 64px);
}
.scenario-launcher {
  position: fixed;
  top: 80px;
  right: 16px;
  z-index: 1004;
}
</style>
