// @ts-check

import hmppsConfig from '@ministryofjustice/eslint-config-hmpps'

export default [...hmppsConfig({ extraIgnorePaths: ['assets'], extraPathsAllowingDevDependencies: ['tests/**'] })]
