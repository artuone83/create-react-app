import { useHomePage } from './useHomePage'

export function HomePage() {
  const { title, today } = useHomePage()

  return (
    <>
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p>{today}</p>
    </>
  )
}
