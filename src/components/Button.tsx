import { BUTTON_LOOKS } from './buttonLooks'
import { KeyHint } from './KeyHint'

interface IProps extends React.ComponentProps<'button'> { look?: keyof typeof BUTTON_LOOKS, hotkey?: string }

export function Button({ look = 'main', className = '', hotkey, children, ...rest }: IProps) {
  return (
    <button type="button" data-hotkey={hotkey} className={`${BUTTON_LOOKS[look]} ${className}`} {...rest}>
      {children}{hotkey && <KeyHint hotkey={hotkey} />}
    </button>
  )
}
