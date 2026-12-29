/** How far something gives when it is pulled past its limit, in pixels. Never more than reach. */
export const resist = (past: number, reach: number) => Math.sign(past) * reach * (1 - Math.exp(-Math.abs(past) / (reach * 3)))
