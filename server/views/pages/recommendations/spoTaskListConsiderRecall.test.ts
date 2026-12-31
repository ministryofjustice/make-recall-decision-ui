import nunjucks from 'nunjucks'

describe('SPO task list back link', () => {
  const env = new nunjucks.Environment(
    new nunjucks.FileSystemLoader([
      'server/views',
      'node_modules/govuk-frontend/dist',
      'node_modules/@ministryofjustice/frontend/',
      'node_modules/@ministryofjustice/frontend/moj/components/',
      'node_modules/@ministryofjustice/hmpps-probation-frontend-components/dist/assets/',
    ]),
    { autoescape: true },
  )
  env.addGlobal('makePageTitle', () => '')
  env.addGlobal('changeLinkUrl', () => '')
  env.addFilter('assetMap', (url: string) => url)

  it.each([
    { enabled: true, href: '/recommendations/123/task-list', browserBack: false },
    { enabled: false, href: '/', browserBack: true },
  ])('renders the back link for newCounterSignatureFlow=$enabled', ({ enabled, href, browserBack }) => {
    const html = env.render('pages/recommendations/spoTaskListConsiderRecall.njk', {
      flags: { newCounterSignatureFlow: enabled },
      backLinkUrl: '/recommendations/123/task-list',
      urlInfo: { basePath: '/recommendations/123/' },
      page: { id: 'spoTaskListConsiderRecall' },
      pageTitles: {},
      pageHeadings: {},
      recommendation: { personOnProbation: { name: 'Jane Bloggs' } },
      feComponents: {},
      user: {},
    })

    const backLink = html.match(/<a href="[^"]*"[^>]*class="govuk-back-link">/)?.[0]
    expect(backLink).toContain(`href="${href}"`)
    if (browserBack) {
      expect(backLink).toContain("data-js='backlink-btn'")
    } else {
      expect(backLink).not.toContain('backlink-btn')
    }
  })
})
