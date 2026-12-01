/** 의존성 없는 최소 SVG 아이콘 모음 (이모지 대신 사용해 환경별 깨짐을 막습니다) */
import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement>

const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  viewBox: '0 0 24 24',
  'aria-hidden': true,
  focusable: false,
}

export function IconLightbulb({ className = 'h-5 w-5', ...rest }: P) {
  return (
    <svg {...base} className={className} {...rest}>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.6 10.8c.4.3.7.8.8 1.3l.1.9h5.4l.1-.9c.1-.5.4-1 .8-1.3A6 6 0 0 0 12 3Z" />
    </svg>
  )
}

export function IconSparkle({ className = 'h-4 w-4', ...rest }: P) {
  return (
    <svg {...base} className={className} {...rest}>
      <path d="M12 3.5 13.6 9l5.4 1.6-5.4 1.6L12 17.7 10.4 12.2 5 10.6 10.4 9 12 3.5Z" />
      <path d="M18.5 16.5 19.2 19l2.3.7-2.3.7-.7 2.4-.7-2.4-2.3-.7 2.3-.7.7-2.5Z" />
    </svg>
  )
}

export function IconCopy({ className = 'h-4 w-4', ...rest }: P) {
  return (
    <svg {...base} className={className} {...rest}>
      <rect x="9" y="9" width="11" height="11" rx="2.2" />
      <path d="M15 5.5A2.5 2.5 0 0 0 12.5 3h-6A3.5 3.5 0 0 0 3 6.5v6A2.5 2.5 0 0 0 5.5 15" />
    </svg>
  )
}

export function IconCheck({ className = 'h-4 w-4', ...rest }: P) {
  return (
    <svg {...base} className={className} {...rest}>
      <path d="m4.5 12.5 5 5 10-11" />
    </svg>
  )
}

export function IconWarning({ className = 'h-4 w-4', ...rest }: P) {
  return (
    <svg {...base} className={className} {...rest}>
      <path d="M10.3 4.2 2.6 17.6A2 2 0 0 0 4.3 20.6h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9.5v4.2M12 16.9h.01" />
    </svg>
  )
}

export function IconInfo({ className = 'h-4 w-4', ...rest }: P) {
  return (
    <svg {...base} className={className} {...rest}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.8h.01" />
    </svg>
  )
}

export function IconSun({ className = 'h-4 w-4', ...rest }: P) {
  return (
    <svg {...base} className={className} {...rest}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  )
}

export function IconMoon({ className = 'h-4 w-4', ...rest }: P) {
  return (
    <svg {...base} className={className} {...rest}>
      <path d="M20.5 14.3A8.5 8.5 0 0 1 9.7 3.5a8.5 8.5 0 1 0 10.8 10.8Z" />
    </svg>
  )
}

export function IconMenu({ className = 'h-5 w-5', ...rest }: P) {
  return (
    <svg {...base} className={className} {...rest}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  )
}

export function IconClose({ className = 'h-4 w-4', ...rest }: P) {
  return (
    <svg {...base} className={className} {...rest}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}

export function IconExternal({ className = 'h-3.5 w-3.5', ...rest }: P) {
  return (
    <svg {...base} className={className} {...rest}>
      <path d="M14 4h6v6M20 4l-8.5 8.5" />
      <path d="M18 14v4.5A2.5 2.5 0 0 1 15.5 21h-9A2.5 2.5 0 0 1 4 18.5v-9A2.5 2.5 0 0 1 6.5 7H11" />
    </svg>
  )
}

export function IconPlus({ className = 'h-4 w-4', ...rest }: P) {
  return (
    <svg {...base} className={className} {...rest}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

export function IconDownload({ className = 'h-4 w-4', ...rest }: P) {
  return (
    <svg {...base} className={className} {...rest}>
      <path d="M12 3v12M7.5 10.5 12 15l4.5-4.5" />
      <path d="M4 17v2.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V17" />
    </svg>
  )
}

export function IconGear({ className = 'h-4 w-4', ...rest }: P) {
  return (
    <svg {...base} className={className} {...rest}>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-3-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H3a2 2 0 1 1 0-4h.2A1.7 1.7 0 0 0 4.4 7L4.3 7a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.6 1Z" />
    </svg>
  )
}

export function IconChevron({ className = 'h-4 w-4', ...rest }: P) {
  return (
    <svg {...base} className={className} {...rest}>
      <path d="m8.5 5 7 7-7 7" />
    </svg>
  )
}

export function IconTrash({ className = 'h-4 w-4', ...rest }: P) {
  return (
    <svg {...base} className={className} {...rest}>
      <path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l.8 12.2A2 2 0 0 0 8.8 21h6.4a2 2 0 0 0 2-1.8L18 7" />
    </svg>
  )
}
