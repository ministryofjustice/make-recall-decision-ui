import { expect } from '@playwright/test'
import { BasePage, PageObject } from './base.page'

export default class LoginPage extends BasePage implements PageObject {
  readonly heading = this.page.getByRole('heading', { name: /Sign in/, exact: true })

  async expectHeading() {
    await expect(this.heading).toBeVisible()
  }

  async login({ username, password }: { username: string; password: string }) {
    await this.page.getByLabel(/username/i).fill(username)
    await this.page.getByLabel(/password/i).fill(password)
    await this.page.getByRole('button', { name: /Sign in/ }).click()
  }

  async checkForNomisLogin() {
    const newLoginHeading = this.page.getByRole('heading', {
      name: 'Private prison and non-HMPPS staff',
      exact: true,
    })

    if ((await newLoginHeading.count()) === 0) {
      return
    }

    await this.page.locator('a#sign-in-other').click()
    await expect(
      this.page.getByRole('heading', {
        name: 'Sign in with a NOMIS, nDelius or partner organisation account',
        exact: true,
      }),
    ).toBeVisible()
  }

  async acceptAcceptableUseStatement() {
    const heading = this.page.locator('h1.govuk-heading-l')

    if ((await heading.textContent())?.trim() !== 'Acceptable use statement') {
      return
    }

    await this.page.locator('input#accept_terms').click()
    await this.page.locator('button#accept-terms').click()
  }

  async skipEmailVerification() {
    const button = this.page.getByRole('button', { name: /Skip for now/ })

    if ((await button.count()) === 0) {
      return
    }

    await button.click()
  }
}
