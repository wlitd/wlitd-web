# ExpandSelect

A select component with dynamic option expansion that wraps FloatSelect and embeds an input with an add button in the dropdown action area.

## Features

- Inherits all properties and behaviors from FloatSelect
- Built-in input and add button in the dropdown action area
- Add a new option by clicking the "Add Option" button or pressing Enter in the input
- Emits the `addOpt` event with the entered text for dynamically appending options
- Ignores empty input
- Clears the input automatically after a successful add
- Clearable input support
- Floating label effect that moves up when focused or has content
- Form integration (inherits size, disabled, and validation status from NFormItem)
- Theme-aware styling using Naive UI theme variables
- Long label truncation with ellipsis

## Props

| Name | Type | Default | Description |
|------|------|---------|-------------|
| placeholder | `string` | - | The placeholder text that floats above the select when focused or has content |
| size | `'tiny' \| 'small' \| 'medium' \| 'large'` | `'medium'` | Select size |
| defaultValue | `Value \| null` | - | Default value |
| status | `'warning' \| 'error'` | - | Validation status |
| disabled | `boolean` | `false` | Whether the select is disabled |

> **Note:** All other props are inherited from Naive UI's [SelectProps](https://www.naiveui.com/en-US/os-theme/components/select#Select-Props).

## Events

| Name | Parameters | Description |
|------|------------|-------------|
| addOpt | `(opt: string)` | Emitted when the input is not empty and the "Add Option" button is clicked or Enter is pressed. The payload is the current input text |

> **Note:** All other events are inherited from Naive UI's Select component.

## Slots

The dropdown action area is occupied by the built-in input and add button, so `ExpandSelect` does not expose custom slots. Use `FloatSelect` directly if you need the `header` / `action` / `empty` / `arrow` slots.

## Usage

```vue
<script setup lang="ts">
import type { SelectOption } from 'naive-ui'
import { reactive, ref } from 'vue'

const opts: SelectOption[] = reactive([
  {
    label: 'Everybody\'s Got Something to Hide Except Me and My Monkey',
    value: 'song0',
    disabled: true
  },
  {
    label: 'Drive My Car',
    value: 'song1'
  },
  {
    label: 'Norwegian Wood',
    value: 'song2'
  }
])

const basicVal = ref<string>('')

function addOpt(opt: string): void {
  opts.push({ label: opt, value: opt })
}
</script>

<template>
  <ExpandSelect v-model:value="basicVal" placeholder="Please Select" :options="opts" @add-opt="addOpt" />
</template>
```
