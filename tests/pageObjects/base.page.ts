import { Locator, Page } from '@playwright/test'

export interface PageObject {
  readonly heading: Locator

  expectHeading(): Promise<void>
}

export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  async open(path: string) {
    await this.page.goto(path)
  }

  async signOut() {
    const fallbackSignOut = this.page.locator('a.probation-common-fallback-header__link[data-qa="signOut"]')

    if (await fallbackSignOut.count()) {
      await fallbackSignOut.click()
      return
    }

    const accountMenu = this.page.locator('button[aria-controls="probation-common-header-user-menu"]')
    const expanded = await accountMenu.getAttribute('aria-expanded')

    if (expanded === 'false') {
      await accountMenu.click()
    } else if (expanded !== 'true') {
      throw new Error('Account menu has an invalid aria-expanded state')
    }

    await this.page
      .locator('#probation-common-header-user-menu')
      .getByRole('link', { name: 'Sign out', exact: true })
      .click()
  }
}
