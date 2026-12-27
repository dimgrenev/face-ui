import type { CollectionItem, ItemGroup, ItemSeparator } from './item'

/** One action of a Menu. */
export interface MenuItem extends CollectionItem {
  /** Makes the item a link to this URL: activation follows it, and modifier keys open it elsewhere as for any link. */
  href?: string
  /** Makes the item a checkbox item that shows a check and is announced as checked while true. */
  checked?: boolean
  /** `destructive` marks an action that deletes or cannot be undone. Default neutral. */
  tone?: 'neutral' | 'destructive'
}

/** A menu item that opens a nested menu of its own items. */
export interface MenuSubmenu extends CollectionItem {
  type: 'submenu'
  /** Items, separators and groups shown in the nested menu. */
  items: readonly MenuItemEntry[]
}

/** What `items` holds: items, submenus, separators, and labelled groups of them. */
export type MenuItemEntry =
  | MenuItem
  | MenuSubmenu
  | ItemSeparator
  | ItemGroup<MenuItem | MenuSubmenu | ItemSeparator>
