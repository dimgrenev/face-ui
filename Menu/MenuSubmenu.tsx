import { Reveal, restingRect } from '../assets/adapters/react/Reveal'
import type { useControlHeight } from '../assets/adapters/react/control-appearance'
/** A nested menu opened from a submenu item. Placement belongs to the parent surface and the first option. */
import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { Membrane } from '../assets/adapters/react/Membrane'
import { useIsomorphicLayoutEffect } from '../assets/adapters/react/use-isomorphic-layout-effect'
import { useComposedRefs } from '../assets/adapters/react/use-composed-refs'
import { useLayer } from '../assets/adapters/react/use-layer'
import type { HoverIntentHandlers } from '../assets/adapters/react/use-hover-intent'
import { usePortalTarget } from '../assets/adapters/react/use-portal-target'
import { useRovingFocus } from '../assets/adapters/react/use-roving-focus'
import { createAnatomy } from '../assets/anatomy'
import type { ItemGroup } from '../assets/internal/item'
import {
  domId,
  readCollection,
  type Entry,
} from '../assets/runtime/collection'
import { keyToMove, readDirection } from '../assets/runtime/keyboard'
import { hasSlotContent } from '../assets/slot-content'
import { Card } from '../Card/Card'
import { Icon } from '../Icon/Icon'
import { Separator } from '../Separator/Separator'
import { Text } from '../Text/Text'
import type { MenuItem, MenuItemEntry, MenuSubmenu } from '../assets/internal/menu-items'

const { getPartAttrs: part } = createAnatomy('menu').parts(
  'content',
  'list',
  'item',
  'icon',
  'separator',
  'group',
  'group-label',
)
const VIEWPORT_INSET = 8

const kindOf = (item: unknown) => {
  const { type } = item as { type?: unknown }
  return type === 'group' || type === 'separator' ? type : 'item'
}

function renderLabel(node: ReactNode) {
  if (!hasSlotContent(node)) return null
  return typeof node === 'string' || typeof node === 'number' ? (
    <Text as="span" membrane={false} inset="none" className="uf-menu-itemLabel">
      {String(node)}
    </Text>
  ) : (
    <span className="uf-menu-itemLabel">{node}</span>
  )
}

function cssLength(value: string) {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}

/** Spread of a single inset stroke. Computed shadows list offset, blur, then spread. */
function insetSpread(shadow: string) {
  if (!shadow.includes('inset')) return 0
  const lengths = [...shadow.matchAll(/-?\d*\.?\d+px/g)].map((match) => Number.parseFloat(match[0]))
  return lengths.length >= 4 ? cssLength(String(lengths[3])) : 0
}

/** Painted stroke on one side. Stable surfaces keep a zero CSS border and paint the stroke on ::before. */
function paintedStroke(node: HTMLElement, side: 'left' | 'right') {
  const view = node.ownerDocument.defaultView
  if (!view) return 0
  const style = view.getComputedStyle(node)
  const border = cssLength(side === 'left' ? style.borderLeftWidth : style.borderRightWidth)
  if (border > 0) return border
  const paint = view.getComputedStyle(node, '::before')
  const paintedBorder = cssLength(side === 'left' ? paint.borderLeftWidth : paint.borderRightWidth)
  return paintedBorder > 0 ? paintedBorder : insetSpread(paint.boxShadow)
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

export function MenuSubmenuSurface({
  open,
  heightAttrs,
  submenu,
  triggerRef,
  parentPanelRef,
  focusOnOpen,
  onSelect,
  onClose,
  hover,
}: {
  open: boolean
  heightAttrs: ReturnType<typeof useControlHeight>
  submenu: MenuSubmenu
  triggerRef: RefObject<HTMLElement | null>
  parentPanelRef: RefObject<HTMLElement | null>
  focusOnOpen: boolean
  onSelect: (details: { value: string; event: MouseEvent<HTMLElement> }) => void
  onClose: (restoreFocus: boolean) => void
  hover: HoverIntentHandlers
}) {
  const portalTarget = usePortalTarget()
  const contentRef = useRef<HTMLDivElement | null>(null)
  const contentRefs = useComposedRefs(contentRef, hover.ref)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)
  const listId = useId()
  const collection = readCollection<MenuItemEntry>(submenu.items, {
    component: 'Menu',
    key: (item) => (item as MenuItem).value,
  })
  const entries = collection.entries.filter((entry) => kindOf(entry.item) === 'item')
  const keys = entries.map((entry) => entry.key)
  const enabledKeys = entries.filter((entry) => !entry.disabled).map((entry) => entry.key)
  const roving = useRovingFocus({
    keys,
    disabled: (key) => collection.get(key)?.disabled !== false,
    orientation: 'vertical',
  })
  const [style, setStyle] = useState({ top: -9999, left: -9999, openRight: true })

  useIsomorphicLayoutEffect(() => {
    if (!open) {
      setStyle(previous => previous.top === -9999 ? previous : { ...previous, top: -9999 })
      return
    }
    const place = () => {
      const trigger = triggerRef.current
      const parentPanel = parentPanelRef.current
      const content = contentRef.current
      const panel = panelRef.current
      const first = content?.querySelector<HTMLElement>('[role^="menuitem"]')
      const view = trigger?.ownerDocument.defaultView
      if (!trigger || !parentPanel || !content || !panel || !first || !view) return
      const triggerRect = restingRect(trigger)
      const parentRect = restingRect(parentPanel)
      const contentRect = content.getBoundingClientRect()
      const panelRect = panel.getBoundingClientRect()
      const optionRect = first.getBoundingClientRect()
      const direction = readDirection(trigger)
      const roomRight = view.innerWidth - parentRect.right - VIEWPORT_INSET
      const roomLeft = parentRect.left - VIEWPORT_INSET
      const preferRight = direction === 'ltr'
      const openRight = preferRight
        ? roomRight >= panelRect.width || roomRight >= roomLeft
        : !(roomLeft >= panelRect.width || roomLeft >= roomRight)
      // Facing strokes share one line: the submenu stroke overlaps the parent stroke.
      const stroke = paintedStroke(parentPanel, openRight ? 'right' : 'left')
      const panelLeft = openRight
        ? parentRect.right - stroke
        : parentRect.left - panelRect.width + stroke
      const left = panelLeft - (panelRect.left - contentRect.left)
      // The first option lines up with the selector. Viewport room can override that.
      const preferredTop = triggerRect.top - (optionRect.top - contentRect.top)
      const minTop = VIEWPORT_INSET
      const maxTop = view.innerHeight - contentRect.height - VIEWPORT_INSET
      const top = clamp(preferredTop, minTop, maxTop)
      setStyle((previous) =>
        previous.openRight === openRight && previous.top === Math.round(top) && previous.left === Math.round(left)
          ? previous
          : { top: Math.round(top), left: Math.round(left), openRight },
      )
    }
    place()
    const view = triggerRef.current?.ownerDocument.defaultView
    if (!view) return
    const frame = view.requestAnimationFrame(place)
    view.addEventListener('resize', place)
    view.addEventListener('scroll', place, true)
    return () => {
      view.cancelAnimationFrame(frame)
      view.removeEventListener('resize', place)
      view.removeEventListener('scroll', place, true)
    }
  }, [open, parentPanelRef, submenu.items, triggerRef])

  useLayer({
    enabled: open && portalTarget !== null,
    contentRef,
    triggerRef,
    autoFocus: focusOnOpen,
    initialFocus: () => {
      const key = enabledKeys[0]
      return key === undefined ? listRef.current : listRef.current?.ownerDocument.getElementById(domId(listId, 'item', key)) ?? listRef.current
    },
    restoreFocus: true,
    onEscape: () => onClose(true),
    onOutside: () => onClose(false),
  })

  const renderItem = ({ key, item, disabled: off }: Entry<MenuItemEntry>) => {
    const { label, icon, href, checked, tone } = item as MenuItem
    const { ref, tabIndex } = roving.item(key)
    const checkable = typeof checked === 'boolean'
    const shared = {
      ...part('item'),
      ref,
      id: domId(listId, 'item', key),
      role: checkable ? 'menuitemcheckbox' : 'menuitem',
      'aria-checked': checkable ? checked : undefined,
      tabIndex,
      className: 'uf-menu-item uf-option uf-control',
      'data-value': key,
      'data-disabled': off || undefined,
      'data-tone': tone === 'destructive' ? tone : undefined,
      onClick: (event: MouseEvent<HTMLElement>) => {
        if (off) return
        onSelect({ value: key, event })
      },
    }
    const content = (
      <>
        {hasSlotContent(icon) && (
          <span {...part('icon')} className="uf-menu-itemIcon" aria-hidden="true">
            {typeof icon === 'string' ? <Icon name={icon} /> : icon}
          </span>
        )}
        {renderLabel(label)}
        {checkable && (
          <span className="uf-menu-itemCheck" aria-hidden="true">
            <Icon name="check" />
          </span>
        )}
      </>
    )
    return (
      <Membrane key={key} fullWidth interactive>
        {typeof href === 'string' && href ? (
          <a {...shared} href={off ? undefined : href} aria-disabled={off || undefined}>
            {content}
          </a>
        ) : (
          <button {...shared} type="button" disabled={off}>
            {content}
          </button>
        )}
      </Membrane>
    )
  }

  const renderEntries = (parent: string | null): ReactNode =>
    collection.children(parent).map((entry) => {
      const kind = kindOf(entry.item)
      if (kind === 'item') return renderItem(entry)
      if (kind === 'separator')
        return (
          <div key={entry.key} {...part('separator')} role="separator">
            <Separator className="uf-menu-separator" />
          </div>
        )
      const { label } = entry.item as ItemGroup<unknown>
      const labelId = domId(listId, 'group', entry.key)
      const labelled = hasSlotContent(label)
      return (
        <div key={entry.key} {...part('group')} role="group" aria-labelledby={labelled ? labelId : undefined}>
          {labelled && (
            <div {...part('group-label')} id={labelId} aria-hidden="true" className="uf-menu-group-label">
              <Text as="span" size="xs" inset="none" membrane={false}>
                {label}
              </Text>
            </div>
          )}
          {renderEntries(entry.key)}
        </div>
      )
    })

  if (!portalTarget) return null
  const name = typeof submenu.textValue === 'string'
    ? submenu.textValue
    : typeof submenu.label === 'string'
      ? submenu.label
      : undefined

  const side = style.openRight ? 'right' : 'left'
  return createPortal(
    <Reveal open={open} side={side} ready={style.top !== -9999}>
      <div
        {...part('content')}
        ref={contentRefs}
        data-submenu=""
        data-side={side}
        data-state="open"
        data-surface="popover"
        {...heightAttrs}
        className="uf-menu-content uf-overlay-dropdown"
        style={{ position: 'fixed', top: style.top, left: style.left, right: 'auto', bottom: 'auto' }}
        onPointerEnter={hover.onPointerEnter}
        onPointerLeave={hover.onPointerLeave}
        onPointerDown={(event: PointerEvent<HTMLDivElement>) => event.stopPropagation()}
      >
        <Membrane fullWidth as="div" className="uf-menu-contentMembrane">
          <Card ref={panelRef} padding="membrane" radius="md" fullWidth className="uf-menu-contentPanel uf-surface-stable">
            <div
              {...part('list')}
              ref={listRef}
              id={listId}
              role="menu"
              aria-orientation="vertical"
              aria-label={name}
              tabIndex={-1}
              className="uf-menu-list"
              onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
                const back = keyToMove(event, 'horizontal', readDirection(triggerRef.current)) === 'prev'
                if (back && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  event.stopPropagation()
                  onClose(true)
                  return
                }
                roving.root.onKeyDown(event)
              }}
              onFocus={roving.root.onFocus}
              onBlur={roving.root.onBlur}
            >
              {renderEntries(null)}
            </div>
          </Card>
        </Membrane>
      </div>
    </Reveal>,
    portalTarget,
  )
}
