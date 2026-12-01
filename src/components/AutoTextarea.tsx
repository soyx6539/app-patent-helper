import { useEffect, useRef, type TextareaHTMLAttributes } from 'react'

type Props = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  value: string
  /** 최소 높이(px). 내용이 적어도 이 높이를 유지합니다. */
  minHeight?: number
}

/** 입력 내용에 맞춰 높이가 늘어나는 textarea (스크롤 없이 전체 내용이 보이도록) */
export default function AutoTextarea({ value, minHeight = 64, className = '', ...rest }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.max(minHeight, el.scrollHeight)}px`
  }, [value, minHeight])

  return (
    <textarea
      ref={ref}
      value={value}
      style={{ minHeight }}
      className={`resize-y overflow-hidden ${className}`}
      {...rest}
    />
  )
}
