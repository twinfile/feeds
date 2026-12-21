# @twinfile/feeds

Provider-agnostic access to public sensor and civic feeds. Callers ask for a capability; the library fetches, parses, and cites the providers. Endpoints, feed lists, citations, and operator URLs live in `data/sources.yml`. Capability tags live in `data/tags.yml` and `data/capabilities.yml`. Callers pass bounds, station, agency, system, or catalog source ids. A same-protocol operator is a YAML row. A new protocol is a module plus a catalog row. Live tile: https://twinfile.github.io/feeds/

Code is MIT. Each record carries the provider license and attribution.

```ts
import { weatherNow, alertsActive, fires, gbfsStations, listCapabilities } from '@twinfile/feeds';

const now = await weatherNow({ at: { lat: 35.0456, lon: -85.3097 }, tz: 'America/New_York', station: 'KCHA' });
const alerts = await alertsActive({ zones: ['TNC065', 'TNZ099'] });
const hotspots = await fires({ bounds: { south: 34.96, west: -85.5, north: 35.18, east: -85.12 } });
const weather = listCapabilities({ tags: ['weather', 'present'], kind: 'capability' });
const bikes = await gbfsStations({ system: 'bluebikes' });
```

## Dev

```bash
yarn install
yarn test
yarn typecheck
yarn build
yarn pages
```
