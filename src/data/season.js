// The Christmas hat on the logo shows from 1 December to 31 December (the visitor's local date), every year.
export const isXmasSeason = (d = new Date()) => d.getMonth() === 11
