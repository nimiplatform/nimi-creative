import { writeFileSync } from 'node:fs'
import { LOCAL_MODEL_CATALOG } from '../apps/web/src/landing/generated/local-model-catalog'
import { PROVIDER_CAPABILITIES } from '../apps/web/src/landing/generated/provider-capabilities'
import {
  nimiRuntimeConfigConnectorVendorLabel as display,
  providerToNimiRuntimeConnectorVendor as vendor,
} from '@nimiplatform/sdk/runtime'
const group = new Set([
  ...Object.keys(LOCAL_MODEL_CATALOG),
  ...PROVIDER_CAPABILITIES.flatMap((p) => p.capabilities),
])
const routes = Object.fromEntries(
  [...group].sort().map((id) => {
    const models = (LOCAL_MODEL_CATALOG[id] || []).map((m) => ({ name: m.label, byo: m.byo === true }))
    const providers = PROVIDER_CAPABILITIES.filter(
      (p) => p.runtimePlane === 'remote' && (p.capabilities as readonly string[]).includes(id),
    )
      .map((p) => display(vendor(p.provider)))
      .sort()
    return [id, { models, providers: [...new Set(providers)] }]
  }),
)
writeFileSync('dist/model-options.json', JSON.stringify({ snapshot: '2026-12-16', routes }))
