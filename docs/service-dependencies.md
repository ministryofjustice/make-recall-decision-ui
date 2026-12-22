# Direct dependencies

- [hmpps-auth](https://github.com/ministryofjustice/hmpps-auth) - for authentication
- [make-recall-decision-api](https://github.com/ministryofjustice/make-recall-decision-api) - main API for the app
- redis - session store, auth token caching, and for caching responses from the API (contact history)

## Monitoring

HMPPS Monitoring exposes `/health`, `/ping`, and `/info`. The services factory supplies application metadata to the
health-check middleware. `/info` reports the package name as `applicationName`, deployment metadata (`BUILD_NUMBER`,
`GIT_REF`, `GIT_BRANCH`, and `PRODUCT_ID`), and the first seven characters of `GIT_REF` as `gitShortHash`.
