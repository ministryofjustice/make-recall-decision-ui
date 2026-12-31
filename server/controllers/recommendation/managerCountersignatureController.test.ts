import { mockNext, mockReq, mockRes } from '../../middleware/testutils/mockRequestUtils'
import { getStatuses, updateRecommendation, updateStatuses } from '../../data/makeDecisionApiClient'
import recommendationApiResponse from '../../../api/responses/get-recommendation.json'
import managerCountersignatureController from './managerCountersignatureController'
import { STATUSES } from '../../middleware/recommendationStatusCheck'
import { appInsightsEvent } from '../../monitoring/azureAppInsights'
import strings from '../../textStrings/en'

jest.mock('../../data/makeDecisionApiClient')
jest.mock('../../monitoring/azureAppInsights')

describe('get', () => {
  it('uses the SPO mode with the new counter signature flow enabled', async () => {
    ;(getStatuses as jest.Mock).mockResolvedValue([{ name: STATUSES.SPO_SIGNATURE_REQUESTED, active: true }])
    const res = mockRes({
      locals: {
        flags: { newCounterSignatureFlow: true },
        recommendation: { crn: 'X123' },
      },
    })

    await managerCountersignatureController.get(mockReq(), res, mockNext())

    expect(res.locals.mode).toEqual('SPO')
    expect(res.locals.page).toEqual({ id: 'lineManagerCountersignature' })
    expect(strings.pageHeadings.countersignThisPartA).toEqual('Countersign this Part A')
  })

  it('load with no data', async () => {
    ;(getStatuses as jest.Mock).mockResolvedValue([{ name: STATUSES.SPO_SIGNATURE_REQUESTED, active: true }])
    const res = mockRes({
      locals: {
        recommendation: { crn: 'X123' },
      },
    })
    const next = mockNext()
    await managerCountersignatureController.get(mockReq(), res, next)

    expect(res.locals.page).toEqual({ id: 'lineManagerCountersignature' })
    expect(res.locals.inputDisplayValues.managerCountersignatureExposition).not.toBeDefined()
    expect(res.render).toHaveBeenCalledWith('pages/recommendations/managerCountersignature')

    expect(next).toHaveBeenCalled()
  })

  it('load with no data for ACO', async () => {
    ;(getStatuses as jest.Mock).mockResolvedValue([{ name: STATUSES.ACO_SIGNATURE_REQUESTED, active: true }])
    const res = mockRes({
      locals: {
        recommendation: { crn: 'X123' },
      },
    })
    const next = mockNext()
    await managerCountersignatureController.get(mockReq(), res, next)

    expect(res.locals.page).toEqual({ id: 'seniorManagerCountersignature' })
    expect(res.locals.inputDisplayValues.managerCountersignatureExposition).not.toBeDefined()
    expect(res.render).toHaveBeenCalledWith('pages/recommendations/managerCountersignature')

    expect(next).toHaveBeenCalled()
  })

  it('load with existing data for SPO', async () => {
    ;(getStatuses as jest.Mock).mockResolvedValue([{ name: STATUSES.SPO_SIGNATURE_REQUESTED, active: true }])
    const res = mockRes({
      locals: {
        flags: { newCounterSignatureFlow: true },
        recommendation: {
          countersignSpoExposition: 'Countersignature text',
          countersignSpoTelephone: '01234567890',
        },
      },
    })

    await managerCountersignatureController.get(mockReq(), res, mockNext())
    expect(res.locals.inputDisplayValues.managerCountersignatureExposition).toEqual('Countersignature text')
    expect(res.locals.inputDisplayValues.telephone).toEqual('01234567890')
  })

  it('load with existing data for ACO', async () => {
    ;(getStatuses as jest.Mock).mockResolvedValue([{ name: STATUSES.ACO_SIGNATURE_REQUESTED, active: true }])
    const res = mockRes({
      locals: {
        recommendation: { countersignAcoExposition: 'Countersignature text' },
      },
    })

    await managerCountersignatureController.get(mockReq(), res, mockNext())
    expect(res.locals.inputDisplayValues.managerCountersignatureExposition).toEqual('Countersignature text')
  })

  it.each(['07123456789', ''])('redisplays submitted phone number "%s" instead of saved values', async telephone => {
    ;(getStatuses as jest.Mock).mockResolvedValue([{ name: STATUSES.SPO_SIGNATURE_REQUESTED, active: true }])
    const res = mockRes({
      locals: {
        recommendation: {
          countersignSpoExposition: 'Saved explanation',
          countersignSpoTelephone: '01234567890',
        },
        unsavedValues: { managerCountersignatureExposition: '', telephone },
      },
    })

    await managerCountersignatureController.get(mockReq(), res, mockNext())

    expect(res.locals.inputDisplayValues.managerCountersignatureExposition).toBe('')
    expect(res.locals.inputDisplayValues.telephone).toBe(telephone)
  })

  it('redisplays a blank ACO explanation instead of the saved explanation', async () => {
    ;(getStatuses as jest.Mock).mockResolvedValue([{ name: STATUSES.ACO_SIGNATURE_REQUESTED, active: true }])
    const res = mockRes({
      locals: {
        recommendation: { countersignAcoExposition: 'Saved explanation' },
        unsavedValues: { managerCountersignatureExposition: '' },
      },
    })

    await managerCountersignatureController.get(mockReq(), res, mockNext())

    expect(res.locals.inputDisplayValues.managerCountersignatureExposition).toBe('')
  })

  it('initial load with error data', async () => {
    const errors = {
      list: [
        {
          name: 'managerCountersignatureExposition',
          href: '#managerCountersignatureExposition',
          errorId: 'missingManagerCountersignatureExposition',
          html: 'Add a comment to confirm your countersignature',
        },
      ],
      managerCountersignatureExposition: {
        text: 'Add a comment to confirm your countersignature',
        href: '#managerCountersignatureExposition',
        errorId: 'missingManagerCountersignatureExposition',
      },
    }
    ;(getStatuses as jest.Mock).mockResolvedValue([{ name: STATUSES.SPO_SIGNATURE_REQUESTED, active: true }])
    const res = mockRes({
      locals: {
        errors,
        recommendation: { countersignSpoExposition: 'Countersignature text' },
      },
    })

    await managerCountersignatureController.get(mockReq(), res, mockNext())
    expect(res.locals.inputDisplayValues.managerCountersignatureExposition).toEqual('Countersignature text')
    expect(res.locals.inputDisplayValues.errors).toEqual(errors)
  })
})

describe('post', () => {
  const crn = 'A12345'
  const userName = 'JoeBloggs'
  const regionCode = 'N07'
  const regionName = 'London'

  it('post with valid data for SPO', async () => {
    ;(updateRecommendation as jest.Mock).mockResolvedValue(recommendationApiResponse)

    const basePath = `/recommendations/123/`
    const req = mockReq({
      params: { recommendationId: '123' },
      body: { mode: 'SPO', managerCountersignatureExposition: 'some value', crn },
    })
    const res = mockRes({
      token: 'token1',
      locals: {
        recommendation: { personOnProbation: { name: 'Joe Bloggs' } },
        urlInfo: { basePath },
        user: { username: userName, region: { code: regionCode, name: regionName } },
      },
    })
    const next = mockNext()

    await managerCountersignatureController.post(req, res, next)

    expect(updateRecommendation).toHaveBeenCalledWith({
      recommendationId: '123',
      token: 'token1',
      valuesToSave: {
        countersignSpoExposition: 'some value',
      },
      featureFlags: {},
    })

    expect(updateStatuses).toHaveBeenCalledWith({
      recommendationId: '123',
      token: 'token1',
      deActivate: [STATUSES.SPO_SIGNATURE_REQUESTED],
      activate: [STATUSES.SPO_SIGNED],
    })

    expect(appInsightsEvent).toHaveBeenCalledWith(
      'mrdSpoCountersignature',
      userName,
      {
        crn,
        recommendationId: '123',
        region: { code: regionCode, name: regionName },
      },
      {},
    )

    expect(res.redirect).toHaveBeenCalledWith(303, `/recommendations/123/countersign-confirmation`)
    expect(next).not.toHaveBeenCalled() // end of the line for posts.
  })

  it('post with valid data for SPO and the new counter signature flow', async () => {
    ;(updateRecommendation as jest.Mock).mockResolvedValue(recommendationApiResponse)

    const basePath = `/recommendations/123/`
    const req = mockReq({
      params: { recommendationId: '123' },
      body: {
        mode: 'SPO',
        managerCountersignatureExposition: 'some value',
        telephone: '01234567890',
        crn,
      },
    })

    const res = mockRes({
      token: 'token1',
      locals: {
        flags: { newCounterSignatureFlow: true },
        recommendation: { personOnProbation: { name: 'Joe Bloggs' } },
        urlInfo: { basePath, fromPageId: 'task-list', fromAnchor: 'countersign-part-a' },
        user: { username: userName, region: { code: regionCode, name: regionName } },
      },
    })

    await managerCountersignatureController.post(req, res, mockNext())

    expect(updateRecommendation).toHaveBeenCalledWith({
      recommendationId: '123',
      token: 'token1',
      valuesToSave: {
        countersignSpoExposition: 'some value',
        countersignSpoTelephone: '01234567890',
      },
      featureFlags: { newCounterSignatureFlow: true },
    })
    expect(res.redirect).toHaveBeenCalledWith(303, '/recommendations/123/countersign-confirmation')
  })

  it('post with valid data for ACO', async () => {
    ;(updateRecommendation as jest.Mock).mockResolvedValue(recommendationApiResponse)

    const basePath = `/recommendations/123/`
    const req = mockReq({
      params: { recommendationId: '123' },
      body: { mode: 'ACO', managerCountersignatureExposition: 'some value', crn },
    })

    const res = mockRes({
      token: 'token1',
      locals: {
        recommendation: { personOnProbation: { name: 'Joe Bloggs' } },
        urlInfo: { basePath },
        user: { username: userName, region: { code: regionCode, name: regionName } },
      },
    })
    const next = mockNext()

    await managerCountersignatureController.post(req, res, next)

    expect(updateRecommendation).toHaveBeenCalledWith({
      recommendationId: '123',
      token: 'token1',
      valuesToSave: {
        countersignAcoExposition: 'some value',
      },
      featureFlags: {},
    })

    expect(updateStatuses).toHaveBeenCalledWith({
      recommendationId: '123',
      token: 'token1',
      deActivate: [STATUSES.ACO_SIGNATURE_REQUESTED],
      activate: [STATUSES.ACO_SIGNED],
    })

    expect(appInsightsEvent).toHaveBeenCalledWith(
      'mrdSrMgrCountersignature',
      userName,
      {
        crn,
        recommendationId: '123',
        region: { code: regionCode, name: regionName },
      },
      {},
    )

    expect(res.redirect).toHaveBeenCalledWith(303, `/recommendations/123/countersign-confirmation`)
    expect(next).not.toHaveBeenCalled() // end of the line for posts.
  })

  it('post with invalid data', async () => {
    ;(updateRecommendation as jest.Mock).mockResolvedValue(recommendationApiResponse)

    const req = mockReq({
      originalUrl: 'some-url',
      params: { recommendationId: '123' },
      body: { mode: 'SPO', managerCountersignatureExposition: '', telephone: '07123456789' },
    })

    const res = mockRes({
      locals: {
        user: { token: 'token1' },
        recommendation: { personOnProbation: { name: 'Joe Bloggs' } },
        urlInfo: { basePath: `/recommendations/123/` },
      },
    })

    await managerCountersignatureController.post(req, res, mockNext())

    expect(updateRecommendation).not.toHaveBeenCalled()
    expect(updateStatuses).not.toHaveBeenCalled()
    expect(req.session.unsavedValues).toEqual({
      managerCountersignatureExposition: '',
      telephone: '07123456789',
    })
    expect(req.session.errors).toEqual([
      {
        errorId: 'missingManagerCountersignatureExposition',
        href: '#managerCountersignatureExposition',
        invalidParts: undefined,
        name: 'managerCountersignatureExposition',
        text: 'Add a comment to confirm your countersignature',
        values: undefined,
      },
    ])
    expect(res.redirect).toHaveBeenCalledWith(303, `some-url`)
  })
})
