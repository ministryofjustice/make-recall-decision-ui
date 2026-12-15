import jwt from 'jsonwebtoken'
import type { Request, Response } from 'express'

import authorisationMiddleware from './authorisationMiddleware'
import HMPPS_AUTH_ROLE from '../@types/hmppsAuthRole'

function createToken(authorities: string[], extra: Record<string, string> = {}) {
  const payload = {
    user_name: 'USER1',
    scope: ['read', 'write'],
    auth_source: 'nomis',
    authorities,
    jti: 'a610a10-cca6-41db-985f-e87efb303aaf',
    client_id: 'clientid',
    ...extra,
  }

  return jwt.sign(payload, 'secret', { expiresIn: '1h' })
}

describe('authorisationMiddleware', () => {
  let req: Request
  const next = jest.fn()

  function createResWithToken({
    authorities,
    userUuid,
    userId,
  }: {
    authorities: string[]
    userUuid?: string
    userId?: string
  }): Response {
    return {
      locals: {
        user: {
          token: createToken(authorities, {
            ...(userUuid && { user_uuid: userUuid }),
            ...(userId && { user_id: userId }),
          }),
        },
      },
      redirect: jest.fn(),
    } as unknown as Response
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('should call next when no required roles', () => {
    const res = createResWithToken({ authorities: [] })

    authorisationMiddleware()(req, res, next)

    expect(next).toHaveBeenCalled()
  })

  it('sets hasSpoRole to true if SPO role is present', () => {
    const res = createResWithToken({ authorities: [HMPPS_AUTH_ROLE.SPO] })

    authorisationMiddleware()(req, res, next)

    expect(res.locals.user.hasSpoRole).toEqual(true)
  })

  it('sets hasPpcsRole to true if PPCS role is present', () => {
    const res = createResWithToken({ authorities: [HMPPS_AUTH_ROLE.PPCS] })

    authorisationMiddleware()(req, res, next)

    expect(res.locals.user.hasPpcsRole).toEqual(true)
  })

  it('sets hasOdmRole to true if ODM role is present', () => {
    const res = createResWithToken({ authorities: [HMPPS_AUTH_ROLE.ODM] })

    authorisationMiddleware()(req, res, next)

    expect(res.locals.user.hasOdmRole).toEqual(true)
  })

  it('should set roles', () => {
    const res = createResWithToken({ authorities: [HMPPS_AUTH_ROLE.SPO, HMPPS_AUTH_ROLE.PO] })

    authorisationMiddleware()(req, res, next)

    expect(res.locals.user.roles).toEqual([HMPPS_AUTH_ROLE.SPO, HMPPS_AUTH_ROLE.PO])
  })

  it('sets hasSpoRole to false if SPO role is not present', () => {
    const res = createResWithToken({ authorities: [HMPPS_AUTH_ROLE.PO] })

    authorisationMiddleware()(req, res, next)

    expect(res.locals.user.hasSpoRole).toEqual(false)
  })

  it('sets the role flags to false when their roles are absent', () => {
    const res = createResWithToken({ authorities: [HMPPS_AUTH_ROLE.PO] })

    authorisationMiddleware()(req, res, next)

    expect(res.locals.user.hasSpoRole).toBe(false)
    expect(res.locals.user.hasPpcsRole).toBe(false)
    expect(res.locals.user.hasPpcsAdminRole).toBe(false)
    expect(res.locals.user.hasOdmRole).toBe(false)
  })

  it('preserves the current PPCS admin flag mapping', () => {
    const res = createResWithToken({ authorities: [HMPPS_AUTH_ROLE.PPCS] })

    authorisationMiddleware()(req, res, next)

    expect(res.locals.user.hasPpcsAdminRole).toBe(true)
  })

  it('sets userUuid and userId from token claims', () => {
    const res = createResWithToken({
      authorities: [HMPPS_AUTH_ROLE.PO],
      userUuid: 'abc-def-123',
      userId: '12345',
    })

    authorisationMiddleware()(req, res, next)

    expect(res.locals.user.userUuid).toEqual('abc-def-123')
    expect(res.locals.user.userId).toEqual('12345')
  })

  it('sets userUuid and userId to undefined when not present in token', () => {
    const res = createResWithToken({ authorities: [HMPPS_AUTH_ROLE.PO] })

    authorisationMiddleware()(req, res, next)

    expect(res.locals.user.userUuid).toBeUndefined()
    expect(res.locals.user.userId).toBeUndefined()
  })

  it.each(['MAKE_RECALL_DECISION_SPO', HMPPS_AUTH_ROLE.SPO])('allows a matching role configured as %s', role => {
    const res = createResWithToken({ authorities: [HMPPS_AUTH_ROLE.SPO] })

    authorisationMiddleware([HMPPS_AUTH_ROLE.PO, role])(req, res, next)

    expect(next).toHaveBeenCalledTimes(1)
    expect(res.redirect).not.toHaveBeenCalled()
    expect(res.locals.user.hasSpoRole).toBe(true)
  })

  it('redirects users without any authorised role', () => {
    const res = createResWithToken({ authorities: [HMPPS_AUTH_ROLE.PO] })

    authorisationMiddleware([HMPPS_AUTH_ROLE.SPO])(req, res, next)

    expect(next).not.toHaveBeenCalled()
    expect(res.redirect).toHaveBeenCalledWith('/authError')
  })

  it('rejects a token without authorities when roles are required', () => {
    const res = createResWithToken({ authorities: [] })
    res.locals.user.token = jwt.sign({ user_name: 'USER1' }, 'secret')

    authorisationMiddleware([HMPPS_AUTH_ROLE.SPO])(req, res, next)

    expect(next).not.toHaveBeenCalled()
    expect(res.redirect).toHaveBeenCalledWith('/authError')
  })

  it('saves the original URL and redirects users without a token to sign in', () => {
    const request = { session: {}, originalUrl: '/some-page?from=other' } as Request
    const res = { locals: {}, redirect: jest.fn() } as unknown as Response

    authorisationMiddleware([HMPPS_AUTH_ROLE.SPO])(request, res, next)

    expect(request.session.returnTo).toBe('/some-page?from=other')
    expect(res.redirect).toHaveBeenCalledWith('/sign-in')
    expect(next).not.toHaveBeenCalled()
  })
})
