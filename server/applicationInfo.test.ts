import fs from 'fs'
import applicationInfoSupplier from './applicationInfo'
import config from './config'

jest.mock('fs')

describe('applicationInfo', () => {
  it('combines the package name with deployment metadata and a short Git hash', () => {
    jest.mocked(fs.readFileSync).mockReturnValue(Buffer.from(JSON.stringify({ name: 'make-recall-decision-ui' })))

    expect(applicationInfoSupplier()).toEqual({
      applicationName: 'make-recall-decision-ui',
      buildNumber: config.buildNumber,
      gitRef: config.gitRef,
      gitShortHash: config.gitRef.substring(0, 7),
      productId: config.productId,
      branchName: config.branchName,
    })
  })

  it('propagates errors when package metadata cannot be read', () => {
    jest.mocked(fs.readFileSync).mockImplementation(() => {
      throw new Error('Package metadata unavailable')
    })

    expect(applicationInfoSupplier).toThrow('Package metadata unavailable')
  })
})
