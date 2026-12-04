export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-16 z-30 h-px overflow-hidden"
      >
        <div className="h-full w-full bg-gradient-to-r from-transparent via-cyan to-transparent [animation:chronos-sweep_0.9s_ease-out_both]" />
      </div>
      <div className="animate-route-enter">{children}</div>
    </div>
  )
}
