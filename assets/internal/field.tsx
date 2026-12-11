/** Field — the one anatomy of every labelled value: label, required marker, control, description, error. */
import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type AriaAttributes,
  type ReactNode,
  type RefObject,
} from 'react'
import { Text } from '../../Text/Text'
import { createAnatomy } from '../anatomy'
import { useIsomorphicLayoutEffect } from '../adapters/react/use-isomorphic-layout-effect'
import { invalidProp } from '../runtime/props'
import { hasSlotContent } from '../slot-content'

/** Label, help and validation props shared by Input, Select, Date, Radio, Rating, Slider and SegmentedControl. */
export interface FieldProps {
  /** Visible name of the value. Empty content leaves naming to aria-label/aria-labelledby. */
  label?: ReactNode
  /** Help for entering the value, announced with the focused control. */
  description?: ReactNode
  /** Validation message; marks the field invalid unless aria-invalid is explicit. Dynamic errors are mirrored to a polite live region. */
  error?: ReactNode
  /** Label above the control, or at its inline start (stacks when narrow). Defaults to top. */
  labelPosition?: 'top' | 'start'
}

/** What a component passes to useField: its field props, the named element's kind and its naming attributes. */
export interface FieldOptions extends FieldProps {
  /** Id of the named element; generated when empty. Part ids derive from it. */
  id?: string
  /** The named element is an input, textarea or button, so the label is a `<label for>`; a group gets a `<span>`. */
  labelable: boolean
  /** Adds the required marker to the label. */
  required?: boolean
  /** Browser validation message from FormValue; shown when `error` is empty. */
  nativeError?: string | null
  /** Changes when the same native validation message needs to be announced again. */
  announcementKey?: unknown
  // The consumer's naming attributes, taken from the component's native props.
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-invalid'?: AriaAttributes['aria-invalid']
}

/** Names, ids and props for one field, from useField; FieldLayout renders its parts. */
export interface Field {
  /** Id of the named element. */
  id: string
  /** Id of the visible label, `${id}-label`. */
  labelId: string
  /** The name: consumer aria-labelledby, else the visible label unless aria-label is set. */
  labelledBy?: string
  /** Consumer ids, then description, then error: for the group root and every focusable element. */
  describedBy?: string
  /** Set aria-invalid only on roles that support it: textbox, combobox, radiogroup, slider. */
  invalid: boolean
  /** For the named element: the labelable control, or the group root. */
  controlProps: {
    id: string
    'aria-label'?: string
    'aria-labelledby'?: string
    'aria-describedby'?: string
  }
  /** For the component root, whose class list starts with `uf-field`. */
  rootProps: { 'data-label-position': 'top' | 'start'; 'data-invalid'?: '' }
  /** What FieldLayout renders; an empty slot is `undefined`. */
  label?: ReactNode
  description?: ReactNode
  error?: ReactNode
  required: boolean
  labelable: boolean
  announcementKey?: unknown
}

const { getPartAttrs: part } = createAnatomy('field').parts(
  'label',
  'required',
  'description',
  'error',
)
const filled = (node: ReactNode) =>
  hasSlotContent(node, { trimText: true }) ? node : undefined

/** Primitive field copy shares Text; composed labels retain their own markup. */
function fieldText(node: ReactNode): ReactNode {
  if (typeof node === 'string' || typeof node === 'number') {
    if (node === '') return node
    return <Text as="span" inset="none" membrane={false}
      style={{ display: 'inline', color: 'inherit', font: 'inherit', letterSpacing: 'inherit' }}>{node}</Text>
  }
  if (Array.isArray(node)) return Children.map(node, fieldText)
  if (isValidElement<{ children?: ReactNode }>(node) && node.type === Fragment)
    return cloneElement(node, undefined, fieldText(node.props.children))
  return node
}

/** Space-separated id references in order, without empties or repeats; `undefined` when none remain. */
export function idList(
  ...lists: Array<string | undefined>
): string | undefined {
  const ids = new Set(lists.join(' ').split(/\s+/).filter(Boolean))
  return ids.size ? [...ids].join(' ') : undefined
}

/** Whether the mounted control has a name: a reference with text, aria-label, a `<label>` or title. */
function isNamed(control: HTMLElement) {
  const referenced = idList(control.getAttribute('aria-labelledby') ?? undefined)
  if (
    referenced
      ?.split(' ')
      .some((id) => control.ownerDocument.getElementById(id)?.textContent?.trim())
  )
    return true
  if (control.getAttribute('aria-label')?.trim()) return true
  // A labelable control is also named by a `<label for>` the consumer wrote elsewhere.
  const labels = (control as HTMLButtonElement).labels
  if (labels && Array.from(labels).some((label) => label.textContent?.trim()))
    return true
  if (control.getAttribute('title')?.trim()) return true
  // Last resort for a text field, as HTML-AAM has it: the placeholder names it.
  return !!(control as HTMLInputElement).placeholder?.trim()
}

/**
 * Reports a control left without an accessible name, once after mount and in development
 * only. The check belongs here rather than in the render: a labelable control is named by
 * any `<label for>` pointing at it, which no render can see — only the mounted DOM answers.
 * `prop` names what the report asks for, `label` for a field and the naming attribute for a
 * component without one. Passing a different ref re-checks, for a control that mounts later.
 */
export function useNameReport(
  component: string,
  control: RefObject<HTMLElement | null>,
  outcome: string,
  prop = 'label',
): void {
  useEffect(() => {
    const element = control.current
    if (element && !isNamed(element))
      invalidProp(component, prop, undefined, outcome)
    // Named once, at the usage: a name added later is the consumer's own doing.
  }, [component, control, outcome, prop])
}

/** Names, describes and marks one field value. The component places `controlProps` and `rootProps`. */
export function useField(options: FieldOptions): Field {
  const generated = useId()
  const id = options.id || generated
  const labelId = `${id}-label`
  const label = filled(options.label)
  const description = filled(options.description)
  const error = filled(options.error) ?? filled(options.nativeError)
  // Only a string names; anything else (JSON data) is ignored rather than crashing the render.
  const ariaLabel =
    typeof options['aria-label'] === 'string'
      ? options['aria-label'].trim() || undefined
      : undefined
  // Native precedence: explicit references, then aria-label, then the visible label.
  const labelledBy =
    idList(options['aria-labelledby']) ??
    (ariaLabel || label === undefined ? undefined : labelId)
  const describedBy = idList(
    options['aria-describedby'],
    description === undefined ? undefined : `${id}-description`,
    error === undefined ? undefined : `${id}-error`,
  )
  const explicit = options['aria-invalid']
  const invalid =
    explicit === undefined
      ? error !== undefined
      : explicit !== false && explicit !== 'false'
  return {
    id,
    labelId,
    labelledBy,
    describedBy,
    invalid,
    controlProps: {
      id,
      'aria-label': ariaLabel,
      'aria-labelledby': labelledBy,
      'aria-describedby': describedBy,
    },
    rootProps: {
      'data-label-position':
        options.labelPosition === 'start' ? 'start' : 'top',
      'data-invalid': invalid ? '' : undefined,
    },
    label,
    description,
    error,
    required: !!options.required,
    labelable: options.labelable,
    announcementKey: options.announcementKey,
  }
}

/** Shared label anatomy, also usable inside a composite control surface. */
export function FieldLabel({ field }: { field: Field }) {
  const { id, label } = field
  if (label === undefined) return null
  const labelProps = {
    ...part('label'),
    id: field.labelId,
    className: 'uf-field__label',
  }
  const labelContent = (
    <>
      {fieldText(label)}
      {field.required && (
        <Text as="span" inset="none" membrane={false}
          {...part('required')}
          className="uf-field__required"
          aria-hidden="true"
          style={{ color: 'var(--uf-color-destructive)', font: 'inherit', letterSpacing: 'inherit' }}
        >
          *
        </Text>
      )}
    </>
  )
  return field.labelable ? <label {...labelProps} htmlFor={id}>{labelContent}</label>
    : <span {...labelProps}>{labelContent}</span>
}

/** The parts around the control, in reading order: label, control, description, error. */
export function FieldLayout({
  field,
  children,
  renderLabel = true,
}: {
  field: Field
  children?: ReactNode
  renderLabel?: boolean
}) {
  const { id, description, error } = field
  const errorRef = useRef<HTMLSpanElement>(null)
  const [announcement, setAnnouncement] = useState('')
  // Commit an empty region before the next task restores the message. A passive
  // effect can batch both writes under load, losing repeated announcements.
  useIsomorphicLayoutEffect(() => {
    setAnnouncement('')
    if (error === undefined) return
    const timer = setTimeout(() => {
      setAnnouncement(errorRef.current?.textContent?.trim() ?? '')
    }, 0)
    return () => clearTimeout(timer)
  }, [error, field.announcementKey])
  return (
    <>
      {renderLabel && <FieldLabel field={field} />}
      {children}
      {description !== undefined && (
        <span
          {...part('description')}
          id={`${id}-description`}
          className="uf-field__description"
        >
          {fieldText(description)}
        </span>
      )}
      {error !== undefined && (
        <span ref={errorRef} {...part('error')} id={`${id}-error`} className="uf-field__error">
          {fieldText(error)}
        </span>
      )}
      <span className="uf-visually-hidden" role="status" aria-live="polite" aria-atomic="true">
        {fieldText(announcement)}
      </span>
    </>
  )
}
