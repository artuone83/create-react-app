import { useLanguageSwitcher } from './useLanguageSwitcher'

export function LanguageSwitcher() {
  const { label, languages, currentLanguage, handleChange } =
    useLanguageSwitcher()

  return (
    <select
      aria-label={label}
      value={currentLanguage}
      onChange={handleChange}
      className="rounded-md border px-2 py-1"
    >
      {languages.map((language) => (
        <option key={language.code} value={language.code} lang={language.code}>
          {language.name}
        </option>
      ))}
    </select>
  )
}
