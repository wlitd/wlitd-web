import type { FloatInputInst } from '../types'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-vue'
import { defineComponent, ref } from 'vue'

describe('floatInput', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('rendering', () => {
    it('should render the placeholder as a label and keep it unfloated when empty', async () => {
      const { getByRole, getByText } = await render(<FloatInput placeholder="Please enter your name" />)

      await expect.element(getByText('Please enter your name')).toBeInTheDocument()
      await expect.element(getByText('Please enter your name')).not.toHaveClass('float-input__label--float')
      await expect.element(getByRole('textbox')).toBeVisible()
    })

    it('should keep the label floated when value is provided', async () => {
      const { getByText } = await render(<FloatInput value="John" placeholder="Please enter your name" />)

      await expect.element(getByText('Please enter your name')).toHaveClass('float-input__label--float')
    })

    it('should keep the label floated when defaultValue is provided', async () => {
      const { getByRole, getByText } = await render(<FloatInput defaultValue="John" placeholder="Please enter your name" />)

      await expect.element(getByText('Please enter your name')).toHaveClass('float-input__label--float')
      await expect.element(getByRole('textbox')).toHaveValue('John')
    })

    it('should render a textarea for textarea type', async () => {
      const { getByRole, getByText } = await render(<FloatInput type="textarea" placeholder="Please enter a description" />)

      expect(getByRole('textbox').element().tagName).toBe('TEXTAREA')
      await expect.element(getByText('Please enter a description')).toHaveClass('float-input__label--textarea')
    })

    it('should pass size and status through to the inner input', async () => {
      const { getByRole } = await render(<FloatInput size="large" status="error" placeholder="Please enter your name" />)

      const inputWrapper = getByRole('textbox').element().closest('.n-input')
      expect(inputWrapper?.classList.contains('n-input--large-size')).toBe(true)
      expect(inputWrapper?.classList.contains('n-input--error-status')).toBe(true)
    })

    it('should disable the input when disabled', async () => {
      const { getByRole } = await render(<FloatInput disabled placeholder="Please enter your name" />)

      await expect.element(getByRole('textbox')).toBeDisabled()
    })
  })

  describe('floating label interaction', () => {
    it('should float the label on focus and reset on blur when empty', async () => {
      const { getByRole, getByText } = await render(<FloatInput placeholder="Please enter your name" />)
      const input = getByRole('textbox')

      await expect.element(getByText('Please enter your name')).not.toHaveClass('float-input__label--float')

      await input.click()
      await expect.element(getByText('Please enter your name')).toHaveClass('float-input__label--float')

      input.element().blur()
      await expect.element(getByText('Please enter your name')).not.toHaveClass('float-input__label--float')
    })

    it('should keep the label floated after blur when it has content', async () => {
      const { getByRole, getByText } = await render(<FloatInput placeholder="Please enter your name" />)
      const input = getByRole('textbox')

      await input.fill('John')
      input.element().blur()

      await expect.element(getByText('Please enter your name')).toHaveClass('float-input__label--float')
    })
  })

  describe('v-model and events', () => {
    it('should update v-model when typing', async () => {
      const value = ref<string | null>('')
      const Wrapper = defineComponent({
        setup() {
          return () => (
            <FloatInput
              value={value.value}
              placeholder="Please enter your name"
              onUpdate:value={(next: string | null | undefined) => {
                value.value = next ?? null
              }}
            />
          )
        }
      })

      const { getByRole } = await render(<Wrapper />)
      await getByRole('textbox').fill('John')

      expect(value.value).toBe('John')
      await expect.element(getByRole('textbox')).toHaveValue('John')
    })

    it('should emit focus and blur events respectively', async () => {
      const { getByRole, emitted } = await render(<FloatInput placeholder="Please enter your name" />)
      const input = getByRole('textbox')

      await input.click()
      expect(emitted('focus')).toHaveLength(1)

      input.element().blur()
      expect(emitted('blur')).toHaveLength(1)
    })
  })

  describe('instance methods', () => {
    it('should apply focus and select methods to the inner input', async () => {
      const inputRef = ref<FloatInputInst>()
      // ref must be bound inside the render function to access the component instance
      const Wrapper = defineComponent({
        setup() {
          return () => <FloatInput ref={inputRef} defaultValue="John" placeholder="Please enter your name" />
        }
      })
      const { getByRole } = await render(<Wrapper />)
      const input = getByRole('textbox')

      inputRef.value?.focus()
      await expect.element(input).toHaveFocus()

      inputRef.value?.select()
      const el = input.element() as HTMLInputElement
      expect(el.selectionStart).toBe(0)
      expect(el.selectionEnd).toBe(4)
    })

    it('should clear the content and reset the label with the clear method', async () => {
      const inputRef = ref<FloatInputInst>()
      const Wrapper = defineComponent({
        setup() {
          return () => <FloatInput ref={inputRef} value="John" placeholder="Please enter your name" />
        }
      })
      const { getByRole, getByText } = await render(<Wrapper />)

      await expect.element(getByText('Please enter your name')).toHaveClass('float-input__label--float')

      inputRef.value?.clear()

      await expect.element(getByRole('textbox')).toHaveValue('')
      await expect.element(getByText('Please enter your name')).not.toHaveClass('float-input__label--float')
    })
  })

  describe('slots', () => {
    it('should render prefix and suffix slots', async () => {
      const { getByText } = await render(
        <FloatInput placeholder="Please enter a keyword">
          {{
            prefix: () => <span>Prefix content</span>,
            suffix: () => <span>Suffix content</span>
          }}
        </FloatInput>
      )

      await expect.element(getByText('Prefix content')).toBeInTheDocument()
      await expect.element(getByText('Suffix content')).toBeInTheDocument()
    })

    it('should pass the current value to the count slot', async () => {
      const { getByRole, getByText } = await render(
        <FloatInput showCount maxlength={10} placeholder="Please enter a nickname">
          {{
            count: ({ value }: { value: string }) => <span>{`${value.length}/10`}</span>
          }}
        </FloatInput>
      )

      await expect.element(getByText('0/10')).toBeInTheDocument()

      await getByRole('textbox').fill('abc')
      await expect.element(getByText('3/10')).toBeInTheDocument()
    })
  })

  describe('invalid usage', () => {
    it('should log an error and render nothing when pair is true', async () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => { })

      const { container } = await render(<FloatInput pair placeholder="Please enter your name" />)

      expect(errorSpy).toHaveBeenCalledWith('FloatInput does not support pair for now, please use the native NInput!')
      expect(container.querySelector('input')).toBeNull()
    })
  })

  describe('form integration', () => {
    it('should inherit the form size inside NFormItem', async () => {
      const { getByRole } = await render(
        <NForm size="small">
          <NFormItem>
            <FloatInput placeholder="Form input" />
          </NFormItem>
        </NForm>
      )

      const inputWrapper = getByRole('textbox').element().closest('.n-input')
      expect(inputWrapper?.classList.contains('n-input--small-size')).toBe(true)
    })
  })
})
