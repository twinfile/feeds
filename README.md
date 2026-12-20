# @twinfile/feeds

Provider-agnostic access to public weather, alerts, and hazard feeds. Callers ask for a capability; the library fetches, parses, and cites the providers. Endpoints, feed lists, and citations live in `data/sources.yml`. Capability tags live in `data/tags.yml` and `data/capabilities.yml`. Live tile: https://twinfile.github.io/feeds/

Code is MIT. Each record carries the provider license and attribution.

```ts
import { weatherNow, alertsActive, fires, listCapabilities } from '@twinfile/feeds';

const now = await weatherNow({ at: { lat: 35.0456, lon: -85.3097 }, tz: 'America/New_York', station: 'KCHA' });
const alerts = await alertsActive({ zones: ['TNC065', 'TNZ099'] });
const hotspots = await fires({ bounds: { south: 34.96, west: -85.5, north: 35.18, east: -85.12 } });
const weather = listCapabilities({ tags: ['weather', 'present'], kind: 'capability' });
```

## Dev

```bash
yarn install
yarn test
yarn typecheck
yarn build
yarn pages
```
