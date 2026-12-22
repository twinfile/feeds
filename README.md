# @twinfile/feeds

Provider-agnostic access to public sensor and civic feeds. Callers ask for a capability; the library fetches, parses, and cites the providers. Endpoints, feed lists, citations, and operator URLs live in `data/sources.yml`. Capability tags live in `data/tags.yml` and `data/capabilities.yml`. Callers pass bounds, station, agency, system, or catalog source ids. A same-protocol operator is a YAML row. A new protocol is a module plus a catalog row.

Live tiles for each capability, with Chattanooga, Boston, Inglewood, Tokyo, Dubai, and Montreal demo maps: https://twinfile.github.io/feeds/

GeoParquet snapshots and a STAC catalog: https://twinfile.github.io/feeds/catalog/catalog.json

| Domain | Tiles |
| --- | --- |
| weather | [now](https://twinfile.github.io/feeds/#weather-now), [forecast](https://twinfile.github.io/feeds/#weather-forecast), [climate history](https://twinfile.github.io/feeds/#climate-history), [normals](https://twinfile.github.io/feeds/#climate-normals), [radar](https://twinfile.github.io/feeds/#radar) |
| air | [model AQI](https://twinfile.github.io/feeds/#air-quality), [AirNow areas](https://twinfile.github.io/feeds/#airnow-areas), [monitors](https://twinfile.github.io/feeds/#airnow-monitors), [Safecast Air](https://twinfile.github.io/feeds/#safecast-air), [Airnote](https://twinfile.github.io/feeds/#airnote) |
| radiation | [Safecast](https://twinfile.github.io/feeds/#radiation) |
| alerts | [NWS](https://twinfile.github.io/feeds/#alerts-active), [Met Office](https://twinfile.github.io/feeds/#metoffice-warnings), [flood](https://twinfile.github.io/feeds/#alerts-flood), [severe](https://twinfile.github.io/feeds/#alerts-severe), [winter](https://twinfile.github.io/feeds/#alerts-winter), [wind](https://twinfile.github.io/feeds/#alerts-wind), [fire](https://twinfile.github.io/feeds/#alerts-fire), [marine](https://twinfile.github.io/feeds/#alerts-marine), [storm reports](https://twinfile.github.io/feeds/#storm-reports) |
| hazards | [earthquakes](https://twinfile.github.io/feeds/#earthquakes), [fires](https://twinfile.github.io/feeds/#fires) |
| space | [SWPC](https://twinfile.github.io/feeds/#space-weather) |
| water | [river](https://twinfile.github.io/feeds/#river-gauge), [rivers](https://twinfile.github.io/feeds/#river-gauges), [USGS](https://twinfile.github.io/feeds/#water-gauges), [tide](https://twinfile.github.io/feeds/#tide), [EA flood reading](https://twinfile.github.io/feeds/#ea-flood-latest), [marine sea level](https://twinfile.github.io/feeds/#marine-sea-level), [predictions](https://twinfile.github.io/feeds/#tide-predictions), [datums](https://twinfile.github.io/feeds/#tide-datums), [flood stages](https://twinfile.github.io/feeds/#tide-flood-levels), [water temp](https://twinfile.github.io/feeds/#water-temperature), [current](https://twinfile.github.io/feeds/#harbor-current), [harbor wind](https://twinfile.github.io/feeds/#harbor-wind) |
| calendar | [holidays](https://twinfile.github.io/feeds/#holidays), [listed holidays](https://twinfile.github.io/feeds/#listed-holidays) |
| transit | [bikes](https://twinfile.github.io/feeds/#bike-stations), [TfL BikePoint](https://twinfile.github.io/feeds/#tfl-bike-points), [TfL line status](https://twinfile.github.io/feeds/#tfl-line-status), SmartHubs neighborhood hubs |
| civic | [ZIP demographics](https://twinfile.github.io/feeds/#zip-demographics), [PEP migration](https://twinfile.github.io/feeds/#county-pep-migration), [IRS migration](https://twinfile.github.io/feeds/#county-irs-migration), [LODES jobs](https://twinfile.github.io/feeds/#county-lodes-jobs), [SVI](https://twinfile.github.io/feeds/#svi-tracts) |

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

Catalog snapshot keys stay in `.env` (see `.env.example`). The Pages build reads `USGS_API_KEY` when it is set.
