import type { SelectOption } from 'naive-ui'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-vue'
import { userEvent } from 'vitest/browser'
import { defineComponent, reactive, ref } from 'vue'

const options: SelectOption[] = [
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
]

function openDropdown(container: Element): void {
  const trigger = container.querySelector('.n-base-selection')
  if (!trigger) {
    throw new Error('Select trigger not found')
  }
  ;(trigger as HTMLElement).click()
}

describe('expandSelect', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('rendering', () => {
    it('should render the placeholder as a label and keep it unfloated when empty', async () => {
      const { getByText } = await render(<ExpandSelect style={{ width: '300px' }} placeholder="Please Select" options={options} />)

      await expect.element(getByText('Please Select')).toBeInTheDocument()
      await expect.element(getByText('Please Select')).not.toHaveClass('float-select__label--float')
    })

    it('should keep the label floated when value is provided', async () => {
      const { getByText } = await render(<ExpandSelect style={{ width: '300px' }} value="song1" placeholder="Please Select" options={options} />)

      await expect.element(getByText('Please Select')).toHaveClass('float-select__label--float')
    })

    it('should render the given options in the dropdown', async () => {
      const { container, getByText } = await render(<ExpandSelect style={{ width: '300px' }} placeholder="Please Select" options={options} />)

      openDropdown(container)

      await expect.element(getByText('Drive My Car')).toBeVisible()
      await expect.element(getByText('Norwegian Wood')).toBeVisible()
    })

    it('should render the built-in input and add button in the dropdown action area', async () => {
      const { container, getByPlaceholder, getByRole } = await render(<ExpandSelect style={{ width: '300px' }} placeholder="Please Select" options={options} />)

      openDropdown(container)

      await expect.element(getByPlaceholder('Please Enter')).toBeVisible()
      await expect.element(getByRole('button', { name: 'Add Option' })).toBeVisible()
    })
  })

  describe('option expanding', () => {
    it('should emit addOpt with the input text when clicking the add button', async () => {
      const { container, getByPlaceholder, getByRole, emitted } = await render(<ExpandSelect style={{ width: '300px' }} placeholder="Please Select" options={options} />)

      openDropdown(container)
      await getByPlaceholder('Please Enter').fill('New Song')
      await getByRole('button', { name: 'Add Option' }).click()

      expect(emitted('addOpt')).toEqual([['New Song']])
    })

    it('should emit addOpt when pressing Enter in the input', async () => {
      const { container, getByPlaceholder, emitted } = await render(<ExpandSelect style={{ width: '300px' }} placeholder="Please Select" options={options} />)

      openDropdown(container)
      await getByPlaceholder('Please Enter').fill('New Song')
      await userEvent.keyboard('{Enter}')

      expect(emitted('addOpt')).toEqual([['New Song']])
    })

    it('should not emit addOpt when the input is empty', async () => {
      const { container, getByRole, emitted } = await render(<ExpandSelect style={{ width: '300px' }} placeholder="Please Select" options={options} />)

      openDropdown(container)
      await getByRole('button', { name: 'Add Option' }).click()

      expect(emitted('addOpt')).toBeUndefined()
    })

    it('should clear the input after adding an option', async () => {
      const { container, getByPlaceholder, getByRole } = await render(<ExpandSelect style={{ width: '300px' }} placeholder="Please Select" options={options} />)

      openDropdown(container)
      const input = getByPlaceholder('Please Enter')
      await input.fill('New Song')
      await getByRole('button', { name: 'Add Option' }).click()

      await expect.element(input).toHaveValue('')
    })

    it('should display a new option when the parent appends it to the option list', async () => {
      const opts = reactive<SelectOption[]>([...options])
      const Wrapper = defineComponent({
        setup() {
          return () => (
            <ExpandSelect
              style={{ width: '300px' }}
              placeholder="Please Select"
              options={opts}
              onAddOpt={(opt: string) => {
                opts.push({ label: opt, value: opt })
              }}
            />
          )
        }
      })
      const { container, getByPlaceholder, getByRole, getByText } = await render(<Wrapper />)

      openDropdown(container)
      await getByPlaceholder('Please Enter').fill('New Song')
      await getByRole('button', { name: 'Add Option' }).click()

      await expect.element(getByText('New Song')).toBeVisible()
    })
  })

  describe('v-model and events', () => {
    it('should update the value when selecting an option', async () => {
      const value = ref<string | null>(null)
      const Wrapper = defineComponent({
        setup() {
          return () => (
            <ExpandSelect
              style={{ width: '300px' }}
              value={value.value}
              options={options}
              placeholder="Please Select"
              onUpdate:value={(next: string | null) => {
                value.value = next
              }}
            />
          )
        }
      })
      const { container, getByText } = await render(<Wrapper />)

      openDropdown(container)
      await getByText('Drive My Car').click()

      expect(value.value).toBe('song1')
      await expect.element(getByText('Please Select')).toHaveClass('float-select__label--float')
    })
  })

  describe('form integration', () => {
    it('should inherit the disabled state inside NFormItem', async () => {
      const { container } = await render(
        <NForm disabled>
          <NFormItem>
            <ExpandSelect style={{ width: '300px' }} placeholder="Please Select" options={options} />
          </NFormItem>
        </NForm>
      )

      const selection = container.querySelector('.n-base-selection')
      expect(selection?.classList.contains('n-base-selection--disabled')).toBe(true)
    })
  })
})
