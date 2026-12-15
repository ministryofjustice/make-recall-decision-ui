import { jwtDecode } from 'jwt-decode'
import type { RequestHandler } from 'express'

import logger from '../../logger'
import HMPPS_AUTH_ROLE from '../@types/hmppsAuthRole'

export default function authorisationMiddleware(authorisedRoles: string[] = []): RequestHandler {
  const authorisedAuthorities = authorisedRoles.map(role => (role.startsWith('ROLE_') ? role : `ROLE_${role}`))

  return (req, res, next) => {
    if (res.locals?.user?.token) {
      const {
        authorities: roles = [],
        user_uuid: userUuid,
        user_id: userId,
      } = jwtDecode(res.locals.user.token) as { authorities?: string[]; user_uuid?: string; user_id?: string }

      if (authorisedAuthorities.length && !roles.some(role => authorisedAuthorities.includes(role))) {
        logger.error('User is not authorised to access this')
        return res.redirect('/authError')
      }

      res.locals.user.roles = roles
      res.locals.user.userId = userId
      res.locals.user.userUuid = userUuid
      res.locals.user.hasSpoRole = roles.includes(HMPPS_AUTH_ROLE.SPO)
      res.locals.user.hasPpcsRole = roles.includes(HMPPS_AUTH_ROLE.PPCS)
      res.locals.user.hasPpcsAdminRole = roles.includes(HMPPS_AUTH_ROLE.PPCS) // should be HMPPS_AUTH_ROLE.PPCS_ADMIN but the role is not yet available
      res.locals.user.hasOdmRole = roles.includes(HMPPS_AUTH_ROLE.ODM)

      if (res.locals.env === 'preprod') {
        logger.info(`User roles: ${JSON.stringify(roles)} for path: ${req.path}`)
      }
      return next()
    }

    req.session.returnTo = req.originalUrl
    return res.redirect('/sign-in')
  }
}
