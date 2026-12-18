import { createContext } from 'react'

/** Whether the screen around this is the one being looked at. Hidden screens stop moving and stop loading. */
export const Awake = createContext(true)
