<script setup lang="ts">
import ErrorMessage from '../components/ErrorMessage.vue';
import UniqueID from '../features/UniqueID';
import { computed } from 'vue';

const modelValue = defineModel()
interface Props {
    placeholder?: string
    error?: string
    required?: boolean
    type?: string
}

const props = withDefaults(defineProps<Props>(), {
    placeholder: '',
    error: '',
    required: false,
    type: 'text'
})

const uuid = UniqueID().getID()
const placeholderErrorClass = computed(() => {
  const base =
    'block w-full rounded-full border-2 px-4 py-3 text-base text-gray-900 placeholder:text-gray-500 bg-white focus:outline-none transition-colors'
  const normal = 'border-gray-900 focus:border-[#19B917]'
  const error = 'border-red-500 focus:border-red-500'
  return `${base} ${isError.value ? error : normal}`
})
const isError = computed(() => {
  return props.error ? true : false
})
</script>

<template>
    <div>
        <div class="mt-2">
            <input 
            :type="type" 
            :id="uuid" 
            :class="placeholderErrorClass" 
            :placeholder="placeholder" 
            v-bind="$attrs"
            v-model="modelValue" 
            :aria-describedby="error ? `${uuid}-error` : undefined"
            :aria-invalid="error ? true : false" 
        />
            <ErrorMessage class="inline-flex text-sm text-red-700" v-if="error" :id="`${uuid}-error`">
                {{ error }}
                <svg xmlns="http://www.w3.org/2000/svg" 
                class="w-6 h-6" 
                fill="none" 
                viewBox="0 0 24 24"
                stroke="currentColor"
                >
                    <path 
                    stroke-linecap="round" 
                    stroke-linejoin="round" 
                    stroke-width="2" 
                    d="M6 18L18 6M6 6l12 12" 
                    />
                </svg>
            </ErrorMessage>
        </div>
    </div>
</template>
