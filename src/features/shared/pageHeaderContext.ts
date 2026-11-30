import { createContext } from 'react'

/** The element in the app header where the current page renders its title. */
export const PageHeaderSlotContext = createContext<HTMLElement | null>(null)
