import nunjucks from 'nunjucks'

describe('back link', () => {
  const env = new nunjucks.Environment(new nunjucks.FileSystemLoader('server/views'), { autoescape: true })
  const template = '{% from "components/back-link/macro.njk" import backLink with context %}{{ backLink() }}'

  it('returns to the booking section when arriving from an edit link', () => {
    const html = env.renderString(template, {
      urlInfo: {
        basePath: '/recommendations/123/',
        fromPageId: 'check-booking-details',
        fromAnchor: 'check-booking-details-heading-7',
      },
    })

    expect(html).toContain('href="/recommendations/123/check-booking-details#check-booking-details-heading-7"')
    expect(html).not.toContain('backlink-btn')
  })

  it('keeps browser back for other navigation', () => {
    const html = env.renderString(template, { urlInfo: { fromPageId: 'task-list', fromAnchor: 'countersign' } })

    expect(html).toContain("data-js='backlink-btn'")
  })
})
