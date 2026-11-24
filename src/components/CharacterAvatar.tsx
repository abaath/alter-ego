interface CharacterAvatarProps {
  name: string
  size?: number
}

export function CharacterAvatar({ name, size = 96 }: CharacterAvatarProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label={`Avatar for ${name}`}
    >
      <circle cx="50" cy="50" r="46" strokeWidth="4" className="fill-panel stroke-primary" />
      <circle cx="50" cy="40" r="15" className="fill-secondary" />
      <path d="M22 82c4-16 15-24 28-24s24 8 28 24" className="fill-secondary" />
    </svg>
  )
}
