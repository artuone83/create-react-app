import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { i18n } from '@/i18n/i18n'
import { renderWithProviders } from '@/test/renderWithProviders'
import { LanguageSwitcher } from './LanguageSwitcher'

describe('LanguageSwitcher', () => {
  afterEach(() => i18n.changeLanguage('en'))

  it('switches the app language', async () => {
    const { user } = renderWithProviders(<LanguageSwitcher />)

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Language' }),
      'pl',
    )

    expect(await screen.findByRole('combobox', { name: 'Język' })).toHaveValue(
      'pl',
    )
    expect(document.documentElement).toHaveAttribute('lang', 'pl')
    expect(localStorage.getItem('language')).toBe('pl')
  })
})
