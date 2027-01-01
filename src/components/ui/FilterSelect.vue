<template>
  <select v-model="selected" class="gr-select" :title="current">
    <option v-if="includePlaceholderOption" value="">{{ placeholder }}</option>
    <option v-for="o in items" :key="o.value" :value="o.value">{{ o.label }}</option>
  </select>
</template>

<script>
export default {
  name: 'FilterSelect',

  props: {
    modelValue: { type: [String, Number], default: '' },
    options: { type: Array, default: () => [] },
    placeholder: { type: String, default: '' },
    valueKey: { type: String, default: 'value' },
    labelKey: { type: String, default: 'label' },
    includePlaceholderOption: { type: Boolean, default: false }
  },

  emits: ['update:modelValue'],

  computed: {
    items() {
      return this.options.map((o) => (typeof o === 'object' ? { value: o[this.valueKey], label: o[this.labelKey] } : { value: o, label: o }))
    },

    current() {
      return this.items.find((o) => String(o.value) === String(this.modelValue))?.label || this.placeholder
    },

    selected: {
      get() {
        return this.modelValue
      },
      set(value) {
        this.$emit('update:modelValue', value)
      }
    }
  }
}
</script>
