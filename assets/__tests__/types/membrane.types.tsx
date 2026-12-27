import type { HTMLAttributes } from 'react'
import { Membrane } from '../../adapters/react/Membrane'

declare const native: HTMLAttributes<HTMLElement>

// Composed controls forward native attributes on both React majors.
;<Membrane {...native} />
;<Membrane popover="manual" />
;<Membrane popover="hint" />
