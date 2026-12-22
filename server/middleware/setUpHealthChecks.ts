import express, { Router } from 'express'
import { monitoringMiddleware, endpointHealthComponent } from '@ministryofjustice/hmpps-monitoring'

import type { ApplicationInfo } from '../applicationInfo'
import logger from '../../logger'
import config from '../config'
import routes from '../../api/routes'

export default function setUpHealthChecks(applicationInfo: ApplicationInfo): Router {
  const router = express.Router()

  const middleware = monitoringMiddleware({
    applicationInfo: {
      ...applicationInfo,
      additionalFields: {
        gitRef: applicationInfo.gitRef,
        gitShortHash: applicationInfo.gitShortHash,
      },
    },
    healthComponents: [
      endpointHealthComponent(logger, 'hmppsAuth', {
        url: config.apis.hmppsAuth.url,
        healthPath: '/health/ping',
        agentConfig: config.apis.hmppsAuth.agent,
      }),
      endpointHealthComponent(logger, 'makeRecallDecisionApi', {
        url: config.apis.makeRecallDecisionApi.url,
        healthPath: routes.healthCheck,
        agentConfig: config.apis.makeRecallDecisionApi.agent,
      }),
      endpointHealthComponent(logger, 'tokenVerification', {
        url: config.apis.tokenVerification.url,
        healthPath: '/health/ping',
        agentConfig: config.apis.tokenVerification.agent,
        enabled: config.apis.tokenVerification.enabled,
      }),
    ],
  })

  router.get('/health', middleware.health)
  router.get('/info', middleware.info)
  router.get('/ping', middleware.ping)

  return router
}
