import { Icon as NamedIcon, textOf, type IconProps as NamedIconProps } from '../assets/Icon'
import { Text } from '../Text/Text'

export { IconProvider, ICON_NAMES } from '../assets/Icon'
export type { IconName, IconProviderProps, IconRenderer } from '../assets/Icon'

export type IconProps =
  | (NamedIconProps & { text?: never })
  | (Omit<NamedIconProps, 'name'> & {
      name?: never
      /** A glyph or short text in the same 20px slot, using body typography. */
      text: string
    })

/** Fixed 20×20 icon for a named pictogram or a short text glyph. */
export function Icon(props: IconProps) {
  if (props.text === undefined) return <NamedIcon {...props} />

  const text = textOf(props.text)
  if (!text) return null
  const title = textOf(props.title)
  const label = textOf(props['aria-label']) ?? title
  return (
    <Text as="span" inset="none" align="center" membrane={false} dir="auto"
      className={['uf-icon', props.className].filter(Boolean).join(' ')}
      data-iconset="text" style={{ ...props.style, width: 20, height: 20 }}
      title={title} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {text}
    </Text>
  )
}

export default Icon
