<script setup lang="ts">
const modelValue = defineModel()

interface BaseInputProps {
  label?: string
}

const props = withDefaults(defineProps<BaseInputProps>(), {
  label: "",
})
</script>

<template>
  <div class="relative w-full group mb-6">
    <!-- Left icon -->
    <span class="absolute left-6 top-4 -translate-y-  text-gray-500 group-focus-within:text-blue-500 transition-colors duration-200">
      <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6" fill="none" stroke="currentColor"
        stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="11" cy="11" r="7"/>
        <path d="m21 21-4.5-4.5"/>
      </svg>
    </span>

    <!-- Input -->
    <input
      v-bind="$attrs"
      v-model="modelValue"
      class="w-full pl-14 pr-4 py-3.5 rounded-2xl border-gray-500 bg-gray-50 text-gray-800 placeholder-gray-400 border-2 border-transparent focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-100 outline-none transition-all duration-200 shadow-sm hover:shadow-md"
      type="text"
      :placeholder="label || 'search...'"
    />
  </div>
</template>