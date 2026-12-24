interface IProps extends React.ComponentProps<'button'> { look?: keyof typeof LOOKS }

const LOOKS = { main: 'bg-brand text-white hover:bg-brand-dark', quiet: 'bg-quiet text-ink hover:bg-quiet-dark' }

export function Button({ look = 'main', className = '', ...rest }: IProps) {
  return <button type="button" className={`rounded-[10px] px-7 py-3.5 text-xl font-bold disabled:cursor-wait disabled:bg-waiting ${LOOKS[look]} ${className}`} {...rest} />
}
