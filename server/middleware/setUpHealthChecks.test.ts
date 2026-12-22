import express from 'express'
import request from 'supertest'
import nock from 'nock'
import setUpHealthChecks from './setUpHealthChecks'
import type { ApplicationInfo } from '../applicationInfo'
import config from '../config'
import routes from '../../api/routes'

describe('setUpHealthChecks', () => {
  const applicationInfo: ApplicationInfo = {
    applicationName: 'make-recall-decision-ui',
    buildNumber: '123',
    gitRef: 'abcdef0123456789',
    gitShortHash: 'abcdef0',
    productId: 'HMPPS520',
    branchName: 'main',
  }

  afterEach(() => {
    nock.cleanAll()
  })

  it('exposes the supplied application metadata through /info', async () => {
    const app = express().use(setUpHealthChecks(applicationInfo))

    const response = await request(app).get('/info').expect(200)

    expect(response.body).toEqual(
      expect.objectContaining({
        git: { branch: applicationInfo.branchName },
        build: {
          artifact: applicationInfo.applicationName,
          version: applicationInfo.buildNumber,
          name: applicationInfo.applicationName,
        },
        productId: applicationInfo.productId,
        gitRef: applicationInfo.gitRef,
        gitShortHash: applicationInfo.gitShortHash,
      }),
    )
  })

  it('responds to /ping', async () => {
    const app = express().use(setUpHealthChecks(applicationInfo))

    await request(app).get('/ping').expect(200)
  })

  it('retains the configured dependency health checks', async () => {
    const auth = nock(config.apis.hmppsAuth.url).get('/health/ping').reply(200, { status: 'UP' })
    const api = nock(config.apis.makeRecallDecisionApi.url).get(routes.healthCheck).reply(200, { status: 'UP' })
    const tokenVerification = config.apis.tokenVerification.enabled
      ? nock(config.apis.tokenVerification.url).get('/health/ping').reply(200, { status: 'UP' })
      : undefined
    const app = express().use(setUpHealthChecks(applicationInfo))

    await request(app).get('/health').expect(200)

    expect(auth.isDone()).toBe(true)
    expect(api.isDone()).toBe(true)
    if (tokenVerification) expect(tokenVerification.isDone()).toBe(true)
  })
})
