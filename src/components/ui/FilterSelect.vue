<script>
import { Fragment, h } from 'vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'

const textOf = (children) => (Array.isArray(children) ? children.map((c) => textOf(c.children ?? c)).join('') : String(children ?? '')).trim()

const readOptions = (nodes, group = '') => nodes.flatMap((node) => {
  if (node.type === Fragment) return readOptions(node.children || [], group)
  if (node.type === 'optgroup') return readOptions(node.children || [], node.props?.label)
  if (node.type !== 'option') return []
  const label = textOf(node.children)
  return [{ value: node.props?.value ?? label, label, group }]
})

export default {
  name: 'FilterSelect',

  props: {
    modelValue: { type: [String, Number, Boolean], default: '' },
    options: { type: Array, default: null },
    placeholder: { type: String, default: '' },
    valueKey: { type: String, default: 'value' },
    labelKey: { type: String, default: 'label' },
    includePlaceholderOption: { type: Boolean, default: false }
  },

  emits: ['update:modelValue', 'change'],

  render() {
    return h(BaseSelect, {
      modelValue: this.modelValue,
      options: this.options || readOptions(this.$slots.default?.() || []),
      placeholder: this.placeholder,
      valueKey: this.options ? this.valueKey : 'value',
      labelKey: this.options ? this.labelKey : 'label',
      includePlaceholderOption: this.includePlaceholderOption,
      'onUpdate:modelValue': (value) => this.$emit('update:modelValue', value),
      onChange: (value) => this.$emit('change', value)
    })
  }
}
</script>
