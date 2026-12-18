const P = {
  search: <><circle cx="10.5" cy="11.5" r="6" /><path d="m15 16 4.5 4.5" /><path d="M18 2.5v4M16 4.5h4" strokeWidth="1.4" /></>,
  user: <><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20c.6-3.6 3.6-5.5 7.5-5.5s6.9 1.9 7.5 5.5" /></>,
  heart: <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />,
  bag: <><path d="M4.5 9h15l-1.3 10.2a1.5 1.5 0 0 1-1.5 1.3H7.3a1.5 1.5 0 0 1-1.5-1.3L4.5 9Z" /><path d="M8.5 9V7.5a3.5 3.5 0 0 1 7 0V9" /></>,
  home: <path d="M3 11.5 12 4l9 7.5M5.5 10v9.5h4.5v-5h4v5h4.5V10" />,
  share: <><path d="M12 15V3.5M8 7l4-4 4 4" /><path d="M5 12v7.5h14V12" /></>,
  grid: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.6" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6" /></>,
  tag: <><path d="M3.5 12.5V4.5h8l9 9-8 8-9-9Z" /><circle cx="8" cy="9" r="1.3" /></>,
  mail: <><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="m4 7.5 8 6 8-6" /></>,
  star: <path d="m12 3.5 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17.4l-5.4 3 1-6.1-4.4-4.3 6.1-.9L12 3.5Z" />,
  arrow: <path d="M7 17 17 7M8.5 7H17v8.5" />,
  chevR: <path d="m9 5 7 7-7 7" />,
<<<<<<< HEAD
  chevD: <path d="m6 9 6 6 6-6" />,
=======
  chevL: <path d="m15 5-7 7 7 7" />,
  chevD: <path d="m6 9 6 6 6-6" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  truck: <><path d="M2.5 6.5h11.5v9H2.5z" /><path d="M14 9.5h4.2l2.8 3v3H14v-6Z" /><circle cx="6.5" cy="17" r="1.8" /><circle cx="17.5" cy="17" r="1.8" /></>,
>>>>>>> development
  filter: <><circle cx="12" cy="12" r="9" /><path d="M7.5 9.5h9M9.5 12.5h5M11 15.5h2" /></>,
  sort: <path d="M4 7h16M4 12h11M4 17h6" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  plus: <path d="M12 6v12M6 12h12" />,
  minus: <path d="M6 12h12" />,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.8" /></>,
}
export function Icon({ n, size = 22, sw = 1.6, ...rest }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...rest}>{P[n]}</svg>
}
export const Quote = () => <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden><path d="M10 7C7 7 5 9.2 5 12.2V17h5.2v-5H7.6C7.6 10.6 8.6 9.6 10 9.4V7Zm9 0c-3 0-5 2.2-5 5.2V17h5.2v-5h-2.6c0-1.4 1-2.4 2.4-2.6V7Z" /></svg>
export const Social = {
  Instagram: <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.6" /><circle cx="17" cy="7" r=".8" fill="currentColor" /></svg>,
  Pinterest: <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="12" cy="12" r="8.5" /><path d="M11 9.5c1.8-.8 3.5.4 3 2.4-.4 1.8-1.6 3-2.8 2.8M11.3 11.5 10 17" /></svg>,
  YouTube: <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><rect x="3" y="6" width="18" height="12" rx="4" /><path d="m10.5 9.5 4 2.5-4 2.5v-5Z" fill="currentColor" /></svg>,
<<<<<<< HEAD
=======
  Facebook: <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 20v-7.5h2.6l.4-3h-3V7.6c0-.9.3-1.5 1.6-1.5h1.5V3.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 4v2.2H9v3h2.5V20h3Z" /></svg>,
>>>>>>> development
}
