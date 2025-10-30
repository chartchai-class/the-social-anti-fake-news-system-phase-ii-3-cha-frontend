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
  <div class="relative w-full group">
    <span class="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-green-500 transition-colors duration-200">
      <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" stroke="currentColor"
        stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="11" cy="11" r="7"/>
        <path d="m21 21-4.5-4.5"/>
      </svg>
    </span>

    <input
      v-bind="$attrs"
      v-model="modelValue"
      class="w-full pl-14 pr-4 py-3 rounded-xl border-2 border-gray-300 bg-gray-50 text-gray-800 placeholder-gray-400 focus:bg-white focus:border-green-500 focus:ring-4 focus:ring-green-100 outline-none transition-all duration-200 shadow-sm hover:shadow-md"
      type="text"
      :placeholder="label || 'Search...'"
    />
  </div>
</template>
