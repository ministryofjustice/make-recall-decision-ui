import { NextFunction, Request, Response } from 'express'
import { getStatuses, updateRecommendation, updateStatuses } from '../../data/makeDecisionApiClient'
import { nextPageLinkUrl } from '../recommendations/helpers/urls'
import { STATUSES } from '../../middleware/recommendationStatusCheck'
import { isMandatoryTextValue } from '../../utils/utils'
import { makeErrorObject } from '../../utils/errors'
import strings from '../../textStrings/en'
import { appInsightsEvent } from '../../monitoring/azureAppInsights'
import EVENTS from '../../utils/constants'

async function get(req: Request, res: Response, next: NextFunction) {
  const { recommendation, user, unsavedValues } = res.locals

  const statuses = await getStatuses({
    recommendationId: String(recommendation.id),
    token: user.token,
  })

  const isSpoSignatureRequested = statuses
    .filter(status => status.active)
    .find(status => status.name === STATUSES.SPO_SIGNATURE_REQUESTED)

  const mode = isSpoSignatureRequested ? 'SPO' : 'ACO'
  const pageId = isSpoSignatureRequested ? 'lineManagerCountersignature' : 'seniorManagerCountersignature'
  const savedExposition =
    mode === 'SPO' ? recommendation.countersignSpoExposition : recommendation.countersignAcoExposition
  const savedTelephone = mode === 'SPO' ? recommendation.countersignSpoTelephone : undefined

  res.locals = {
    ...res.locals,
    page: {
      id: pageId,
    },
    mode,
    inputDisplayValues: {
      errors: res.locals.errors,
      managerCountersignatureExposition: unsavedValues
        ? unsavedValues.managerCountersignatureExposition
        : savedExposition,
      telephone: unsavedValues ? unsavedValues.telephone : savedTelephone,
    },
  }

  res.render(`pages/recommendations/managerCountersignature`)
  next()
}

async function post(req: Request, res: Response, _: NextFunction) {
  const { recommendationId } = req.params
  const { managerCountersignatureExposition, telephone, mode, crn } = req.body

  if (mode !== 'SPO' && mode !== 'ACO') {
    throw new Error('Invalid mode')
  }

  const isSpoMode = (): boolean => mode === 'SPO'

  const {
    flags,
    user: { token, username, region },
    urlInfo,
  } = res.locals

  const errors = []

  if (!isMandatoryTextValue(managerCountersignatureExposition)) {
    const errorId = 'missingManagerCountersignatureExposition'
    errors.push(
      makeErrorObject({
        id: 'managerCountersignatureExposition',
        text: strings.errors[errorId],
        errorId,
      }),
    )
  }

  if (errors.length > 0) {
    req.session.errors = errors
    req.session.unsavedValues = { managerCountersignatureExposition, telephone }
    return res.redirect(303, req.originalUrl)
  }
  await updateRecommendation({
    recommendationId,
    valuesToSave: isSpoMode()
      ? {
          countersignSpoExposition: managerCountersignatureExposition,
          ...(flags?.newCounterSignatureFlow && telephone !== undefined ? { countersignSpoTelephone: telephone } : {}),
        }
      : { countersignAcoExposition: managerCountersignatureExposition },
    token,
    featureFlags: flags,
  })

  if (isSpoMode()) {
    await updateStatuses({
      recommendationId,
      token,
      deActivate: [STATUSES.SPO_SIGNATURE_REQUESTED],
      activate: [STATUSES.SPO_SIGNED],
    })
  } else {
    await updateStatuses({
      recommendationId,
      token,
      deActivate: [STATUSES.ACO_SIGNATURE_REQUESTED],
      activate: [STATUSES.ACO_SIGNED],
    })
  }

  appInsightsEvent(
    isSpoMode() ? EVENTS.SPO_COUNTERSIGNATURE : EVENTS.SENIOR_MANAGER_COUNTERSIGNATURE,
    username,
    { crn, recommendationId, region },
    flags,
  )

  return res.redirect(
    303,
    nextPageLinkUrl({ nextPageId: 'countersign-confirmation', urlInfo: { ...urlInfo, fromPageId: undefined } }),
  )
}

export default { get, post }
