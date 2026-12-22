import applicationInfoSupplier from '../applicationInfo'
import { createRedisClient } from '../data/redisClient'
import HmppsAuthClient from '../data/hmppsAuthClient'
import TokenStore from '../data/tokenStore'
import UserService from './userService'

export const services = () => {
  const applicationInfo = applicationInfoSupplier()
  const hmppsAuthClient = new HmppsAuthClient(new TokenStore(createRedisClient()))

  return {
    applicationInfo,
    userService: new UserService(hmppsAuthClient),
  }
}

export type Services = ReturnType<typeof services>
