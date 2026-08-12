import type { ButtonProps, ButtonSize } from 'naive-ui'

export interface RippleButtonProps extends /* @vue-ignore */ ButtonProps {
  round?: boolean
  circle?: boolean
  size?: ButtonSize
  disabled?: boolean
  block?: boolean
}

export type ProButtonInst = InstanceType<typeof RippleButton>
