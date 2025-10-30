<script setup lang="ts">
defineProps<{
  isConfirmModalVisible: boolean
  newsToDelete?: string
}>()

const emit = defineEmits<{
  (e: 'confirm'): void
  (e: 'cancel'): void
}>()

const onConfirm = () => emit('confirm')
const onCancel = () => emit('cancel')
</script>

<template>
  <Transition
    enter-active-class="transition-opacity duration-200 ease-out"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition-opacity duration-200 ease-in"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div v-if="isConfirmModalVisible" class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" @click="onCancel"></div>

      <Transition
        enter-active-class="transition-all duration-300 ease-out"
        enter-from-class="opacity-0 scale-90 translate-y-4"
        enter-to-class="opacity-100 scale-100 translate-y-0"
        leave-active-class="transition-all duration-200 ease-in"
        leave-from-class="opacity-100 scale-100 translate-y-0"
        leave-to-class="opacity-0 scale-90 translate-y-4"
      >
        <div v-if="isConfirmModalVisible" class="relative z-10 bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
          <div class="p-6 text-center">
            <div class="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mt-6">
              <span class="text-4xl">🗑️</span>
            </div>
            <h3 class="text-2xl font-semibold text-gray-900 mt-4">Delete News Item?</h3>
            <p class="text-gray-600 mt-2 px-4">
              Are you sure you want to delete this news item?
              <strong class="block mt-1">{{ newsToDelete }}</strong>
            </p>
          </div>
          <div class="p-6 bg-gray-50 flex justify-center gap-3">
            <button
              @click="onCancel"
              class="px-5 py-2.5 rounded-xl font-semibold bg-gray-200 text-gray-700 hover:bg-gray-300 transition-all duration-200"
            >
              Cancel
            </button>
            <button
              @click="onConfirm"
              class="px-5 py-2.5 rounded-xl font-semibold bg-red-600 text-white hover:bg-red-700 transition-all duration-200"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      </Transition>
    </div>
  </Transition>
</template>
