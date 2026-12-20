/** Generated from data/*.yml. Run `yarn catalog`. */
export const CATALOG_RAW = {
  "open-meteo": {
    "citation": {
      "provider": "open-meteo",
      "license": "CC BY 4.0",
      "attribution": "Weather data by Open-Meteo.com",
      "url": "https://open-meteo.com/"
    },
    "forecast": "https://api.open-meteo.com/v1/forecast",
    "archive": "https://archive-api.open-meteo.com/v1/archive",
    "air": "https://air-quality-api.open-meteo.com/v1/air-quality"
  },
  "nws": {
    "citation": {
      "provider": "nws",
      "license": "public domain (US Government work)",
      "attribution": "NOAA National Weather Service",
      "url": "https://www.weather.gov/"
    },
    "observation": "https://api.weather.gov/stations/{station}/observations/latest",
    "alerts": "https://api.weather.gov/alerts/active"
  },
  "metar": {
    "citation": {
      "provider": "awc",
      "license": "public domain (US Government work)",
      "attribution": "NOAA Aviation Weather Center",
      "url": "https://aviationweather.gov/"
    },
    "observation": "https://aviationweather.gov/api/data/metar"
  },
  "usgs": {
    "citation": {
      "provider": "usgs",
      "license": "public domain (US Government work)",
      "attribution": "U.S. Geological Survey",
      "url": "https://earthquake.usgs.gov/"
    },
    "fdsn": "https://earthquake.usgs.gov/fdsnws/event/1/query",
    "feed": "https://earthquake.usgs.gov/earthquakes/feed/v1.0/{path}",
    "significantWeek": "summary/significant_week.geojson"
  },
  "firms": {
    "citation": {
      "provider": "firms",
      "license": "NASA open data",
      "attribution": "NASA FIRMS",
      "url": "https://firms.modaps.eosdis.nasa.gov/"
    },
    "usa": [
      "https://firms.modaps.eosdis.nasa.gov/data/active_fire/noaa-20-viirs-c2/csv/J1_VIIRS_C2_USA_contiguous_and_Hawaii_24h.csv",
      "https://firms.modaps.eosdis.nasa.gov/data/active_fire/noaa-21-viirs-c2/csv/J2_VIIRS_C2_USA_contiguous_and_Hawaii_24h.csv",
      "https://firms.modaps.eosdis.nasa.gov/data/active_fire/modis-c6.1/csv/MODIS_C6_1_USA_contiguous_and_Hawaii_24h.csv"
    ]
  },
  "swpc": {
    "citation": {
      "provider": "swpc",
      "license": "public domain (US Government work)",
      "attribution": "NOAA Space Weather Prediction Center",
      "url": "https://www.swpc.noaa.gov/"
    },
    "base": "https://services.swpc.noaa.gov",
    "kpForecast": "/products/noaa-planetary-k-index-forecast.json",
    "aurora": "/json/ovation_aurora_latest.json",
    "flares": "/json/goes/primary/xray-flares-latest.json",
    "solarWind": "/products/summary/solar-wind-speed.json",
    "magneticField": "/products/summary/solar-wind-mag-field.json",
    "scales": "/products/noaa-scales.json"
  },
  "nager": {
    "citation": {
      "provider": "nager",
      "license": "public holiday data (Nager.Date)",
      "attribution": "Nager.Date",
      "url": "https://date.nager.at/"
    },
    "countries": "https://date.nager.at/api/v3/AvailableCountries",
    "holidays": "https://date.nager.at/api/v3/PublicHolidays/{year}/{country}"
  },
  "safecast": {
    "citation": {
      "provider": "safecast",
      "license": "CC0",
      "attribution": "Safecast",
      "url": "https://safecast.org/"
    },
    "measurements": "https://api.safecast.org/measurements.json"
  },
  "coops": {
    "citation": {
      "provider": "noaa-coops",
      "license": "public domain (US Government work)",
      "attribution": "NOAA Tides and Currents",
      "url": "https://tidesandcurrents.noaa.gov/"
    },
    "waterLevel": "https://api.tidesandcurrents.noaa.gov/api/prod/datagetter",
    "stations": "https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations"
  },
  "acis": {
    "citation": {
      "provider": "acis",
      "license": "public domain (US Government work)",
      "attribution": "NOAA Regional Climate Centers ACIS",
      "url": "https://www.rcc-acis.org/"
    },
    "station": "https://data.rcc-acis.org/StnData"
  },
  "airnow": {
    "citation": {
      "provider": "airnow",
      "license": "public domain (US Government work)",
      "attribution": "EPA AirNow",
      "url": "https://www.airnow.gov/"
    },
    "today": "https://s3-us-west-1.amazonaws.com/files.airnowtech.org/airnow/today"
  },
  "iem": {
    "citation": {
      "provider": "iem",
      "license": "NOAA data public domain; IEM asks for credit",
      "attribution": "Iowa Environmental Mesonet",
      "url": "https://mesonet.agron.iastate.edu/"
    },
    "radarMeta": "https://mesonet.agron.iastate.edu/data/gis/images/4326/USCOMP/n0q_0.json",
    "radarTiles": "https://mesonet.agron.iastate.edu/cache/tile.py/1.0.0/ridge::USCOMP-N0Q-{stamp}/{z}/{x}/{y}.png",
    "radarWms": "https://mesonet.agron.iastate.edu/cgi-bin/wms/nexrad/n0q-t.cgi",
    "lsr": "https://mesonet.agron.iastate.edu/geojson/lsr.geojson"
  },
  "nwps": {
    "citation": {
      "provider": "nwps",
      "license": "public domain (US Government work)",
      "attribution": "NOAA National Water Prediction Service",
      "url": "https://water.noaa.gov/"
    },
    "gauge": "https://api.water.noaa.gov/nwps/v1/gauges/{station}",
    "gauges": "https://api.water.noaa.gov/nwps/v1/gauges"
  },
  "usgsWater": {
    "citation": {
      "provider": "usgs",
      "license": "public domain (US Government work)",
      "attribution": "U.S. Geological Survey",
      "url": "https://waterdata.usgs.gov/"
    },
    "latest": "https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items",
    "locations": "https://api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations/items"
  },
  "gbfs": {
    "citation": {
      "provider": "gbfs",
      "license": "operator feed terms",
      "attribution": "GBFS",
      "url": "https://gbfs.org/"
    }
  }
} as const;
export const TAGS_RAW = {
  "domain": [
    "weather",
    "air",
    "water",
    "alerts",
    "hazards",
    "space",
    "radiation",
    "calendar",
    "transit"
  ],
  "time": [
    "past",
    "present",
    "future"
  ],
  "basis": [
    "observed",
    "estimated",
    "scheduled",
    "historical"
  ],
  "place": [
    "point",
    "bounds",
    "station",
    "zones",
    "areas",
    "country",
    "world"
  ],
  "kind": [
    "capability",
    "primitive"
  ]
} as const;
export const CAPABILITIES_RAW = [
  {
    "id": "weather-now",
    "kind": "capability",
    "fn": "weatherNow",
    "name": "Current weather at a point",
    "tags": [
      "weather",
      "present",
      "point",
      "station"
    ],
    "basis": [
      "observed",
      "estimated"
    ],
    "providers": [
      "open-meteo",
      "nws",
      "metar"
    ],
    "returns": "WeatherNow",
    "query": [
      "at",
      "tz",
      "station"
    ]
  },
  {
    "id": "weather-forecast",
    "kind": "capability",
    "fn": "weatherForecast",
    "name": "Hourly and daily weather window",
    "tags": [
      "weather",
      "past",
      "present",
      "future",
      "point"
    ],
    "basis": [
      "estimated"
    ],
    "providers": [
      "open-meteo"
    ],
    "returns": "WeatherForecast",
    "query": [
      "at",
      "tz",
      "hours",
      "pastDays",
      "forecastDays"
    ]
  },
  {
    "id": "alerts-active",
    "kind": "capability",
    "fn": "alertsActive",
    "name": "Active official weather alerts",
    "tags": [
      "alerts",
      "present",
      "zones",
      "point",
      "areas"
    ],
    "basis": [
      "observed",
      "estimated"
    ],
    "providers": [
      "nws"
    ],
    "returns": "WeatherAlert[]",
    "query": [
      "zones",
      "point",
      "areas"
    ]
  },
  {
    "id": "earthquakes",
    "kind": "capability",
    "fn": "earthquakes",
    "name": "Recent earthquakes near a point",
    "tags": [
      "hazards",
      "past",
      "present",
      "point"
    ],
    "basis": [
      "observed",
      "historical"
    ],
    "providers": [
      "usgs"
    ],
    "returns": "Quake[]",
    "query": [
      "at",
      "days",
      "radiusKm"
    ]
  },
  {
    "id": "fires",
    "kind": "capability",
    "fn": "fires",
    "name": "Active fire detections",
    "tags": [
      "hazards",
      "present",
      "bounds",
      "world"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "firms"
    ],
    "returns": "Fire[]",
    "query": [
      "bounds",
      "region",
      "maxAgeMs",
      "limit"
    ]
  },
  {
    "id": "space-weather",
    "kind": "capability",
    "fn": "spaceWeather",
    "name": "Space weather and aurora near a point",
    "tags": [
      "space",
      "present",
      "future",
      "point"
    ],
    "basis": [
      "observed",
      "estimated"
    ],
    "providers": [
      "swpc"
    ],
    "returns": "SpaceWeather",
    "query": [
      "at"
    ]
  },
  {
    "id": "holidays",
    "kind": "capability",
    "fn": "holidays",
    "name": "Public holidays for a country",
    "tags": [
      "calendar",
      "past",
      "present",
      "future",
      "country"
    ],
    "basis": [
      "scheduled"
    ],
    "providers": [
      "nager"
    ],
    "returns": "Holiday[]",
    "query": [
      "year",
      "country",
      "counties"
    ]
  },
  {
    "id": "air-quality",
    "kind": "capability",
    "fn": "airQuality",
    "name": "Model air quality and UV at a point",
    "tags": [
      "air",
      "present",
      "future",
      "point"
    ],
    "basis": [
      "estimated"
    ],
    "providers": [
      "open-meteo"
    ],
    "returns": "AirQuality",
    "query": [
      "at",
      "tz"
    ]
  },
  {
    "id": "radiation",
    "kind": "capability",
    "fn": "radiation",
    "name": "Radiation readings near a point",
    "tags": [
      "radiation",
      "present",
      "point",
      "bounds"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "safecast"
    ],
    "returns": "RadiationReading[]",
    "query": [
      "at",
      "bounds",
      "distanceM"
    ]
  },
  {
    "id": "tide",
    "kind": "capability",
    "fn": "tide",
    "name": "Tide gauge water level",
    "tags": [
      "water",
      "present",
      "station"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "coops"
    ],
    "returns": "Tide",
    "query": [
      "station"
    ]
  },
  {
    "id": "tide-predictions",
    "kind": "capability",
    "fn": "tidePredictions",
    "name": "Tide predictions and high/low water",
    "tags": [
      "water",
      "past",
      "present",
      "future",
      "station"
    ],
    "basis": [
      "estimated"
    ],
    "providers": [
      "coops"
    ],
    "returns": "TidePredictions",
    "query": [
      "station",
      "datum",
      "hours",
      "intervalMin"
    ]
  },
  {
    "id": "tide-datums",
    "kind": "capability",
    "fn": "tideDatums",
    "name": "Tide station datums",
    "tags": [
      "water",
      "present",
      "station"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "coops"
    ],
    "returns": "TideDatums",
    "query": [
      "station"
    ]
  },
  {
    "id": "tide-flood-levels",
    "kind": "capability",
    "fn": "tideFloodLevels",
    "name": "Tide station flood stages",
    "tags": [
      "water",
      "present",
      "station"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "coops"
    ],
    "returns": "TideFloodLevels",
    "query": [
      "station"
    ]
  },
  {
    "id": "water-temperature",
    "kind": "capability",
    "fn": "waterTemperature",
    "name": "Latest coastal water temperature",
    "tags": [
      "water",
      "present",
      "station"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "coops"
    ],
    "returns": "WaterTemperature",
    "query": [
      "station"
    ]
  },
  {
    "id": "harbor-current",
    "kind": "capability",
    "fn": "harborCurrent",
    "name": "Harbor current speed and direction",
    "tags": [
      "water",
      "present",
      "station"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "coops"
    ],
    "returns": "HarborCurrent",
    "query": [
      "station"
    ]
  },
  {
    "id": "harbor-wind",
    "kind": "capability",
    "fn": "harborWind",
    "name": "Harbor wind speed and direction",
    "tags": [
      "water",
      "present",
      "station"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "coops"
    ],
    "returns": "HarborWind",
    "query": [
      "station"
    ]
  },
  {
    "id": "weather-archive",
    "kind": "primitive",
    "fn": "fetchOpenMeteoDailyArchive",
    "name": "Historical daily weather series",
    "tags": [
      "weather",
      "past",
      "point"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "open-meteo"
    ],
    "returns": "OpenMeteoDailySeries",
    "query": [
      "at",
      "startDate",
      "endDate"
    ]
  },
  {
    "id": "weather-series",
    "kind": "primitive",
    "fn": "fetchOpenMeteoSeries",
    "name": "Open-Meteo forecast or archive series",
    "tags": [
      "weather",
      "past",
      "present",
      "future",
      "point"
    ],
    "basis": [
      "estimated",
      "historical"
    ],
    "providers": [
      "open-meteo"
    ],
    "returns": "object",
    "query": [
      "at",
      "tz",
      "resolution",
      "fields",
      "startDate",
      "endDate",
      "historical"
    ]
  },
  {
    "id": "nws-observation",
    "kind": "primitive",
    "fn": "parseNwsObservation",
    "name": "Parse an NWS station observation",
    "tags": [
      "weather",
      "present",
      "station"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "nws"
    ],
    "returns": "StationObs",
    "query": []
  },
  {
    "id": "metar",
    "kind": "primitive",
    "fn": "parseMetar",
    "name": "Parse an airport METAR",
    "tags": [
      "weather",
      "present",
      "station"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "metar"
    ],
    "returns": "StationObs",
    "query": []
  },
  {
    "id": "wmo",
    "kind": "primitive",
    "fn": "fromWmo",
    "name": "Map a WMO weather code to a condition",
    "tags": [
      "weather",
      "present"
    ],
    "basis": [
      "estimated"
    ],
    "providers": [
      "open-meteo"
    ],
    "returns": "WeatherCondition",
    "query": []
  },
  {
    "id": "nws-alerts-raw",
    "kind": "primitive",
    "fn": "fetchNwsActiveAlerts",
    "name": "Raw NWS active alerts GeoJSON",
    "tags": [
      "alerts",
      "present",
      "zones",
      "point",
      "areas"
    ],
    "basis": [
      "observed",
      "estimated"
    ],
    "providers": [
      "nws"
    ],
    "returns": "object",
    "query": [
      "zones",
      "point",
      "areas"
    ]
  },
  {
    "id": "usgs-feed",
    "kind": "primitive",
    "fn": "fetchUsgsFeed",
    "name": "Raw USGS earthquake feed",
    "tags": [
      "hazards",
      "past",
      "present",
      "world"
    ],
    "basis": [
      "observed",
      "historical"
    ],
    "providers": [
      "usgs"
    ],
    "returns": "object",
    "query": [
      "feedPath"
    ]
  },
  {
    "id": "usgs-fdsn",
    "kind": "primitive",
    "fn": "fetchUsgsFdsn",
    "name": "Raw USGS FDSN event query",
    "tags": [
      "hazards",
      "past",
      "present",
      "point"
    ],
    "basis": [
      "observed",
      "historical"
    ],
    "providers": [
      "usgs"
    ],
    "returns": "object",
    "query": [
      "start",
      "end",
      "minMagnitude",
      "at",
      "radiusKm"
    ]
  },
  {
    "id": "firms-csv",
    "kind": "primitive",
    "fn": "fetchFirmsCsv",
    "name": "Raw FIRMS detection CSV",
    "tags": [
      "hazards",
      "present",
      "world"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "firms"
    ],
    "returns": "string",
    "query": []
  },
  {
    "id": "swpc-scales",
    "kind": "primitive",
    "fn": "fetchSwpcScaleAlerts",
    "name": "Raw SWPC NOAA scale alerts",
    "tags": [
      "space",
      "present"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "swpc"
    ],
    "returns": "SwpcScaleAlert[]",
    "query": []
  },
  {
    "id": "nager-holidays",
    "kind": "primitive",
    "fn": "fetchNagerHolidays",
    "name": "Raw Nager.Date holiday list",
    "tags": [
      "calendar",
      "past",
      "present",
      "future",
      "country"
    ],
    "basis": [
      "scheduled"
    ],
    "providers": [
      "nager"
    ],
    "returns": "object",
    "query": [
      "year",
      "country"
    ]
  },
  {
    "id": "climate-history",
    "kind": "capability",
    "fn": "climateHistory",
    "name": "Daily climate observations for a station",
    "tags": [
      "weather",
      "past",
      "station"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "acis"
    ],
    "returns": "ClimateDay[]",
    "query": [
      "station",
      "startDate",
      "endDate"
    ]
  },
  {
    "id": "climate-normals",
    "kind": "capability",
    "fn": "climateNormals",
    "name": "Daily climate normals and records",
    "tags": [
      "weather",
      "past",
      "present",
      "station"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "acis"
    ],
    "returns": "ClimateNormals",
    "query": [
      "station",
      "date",
      "recordsFromYear"
    ]
  },
  {
    "id": "radar",
    "kind": "capability",
    "fn": "radarComposite",
    "name": "NEXRAD composite frames for a bounding box",
    "tags": [
      "weather",
      "present",
      "bounds"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "iem"
    ],
    "returns": "RadarComposite",
    "query": [
      "bounds",
      "width",
      "height",
      "frames"
    ]
  },
  {
    "id": "airnow-areas",
    "kind": "capability",
    "fn": "airNowAreas",
    "name": "Observed AirNow reporting-area AQI",
    "tags": [
      "air",
      "present",
      "areas"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "airnow"
    ],
    "returns": "AirNowArea[]",
    "query": [
      "state",
      "areas",
      "tz"
    ]
  },
  {
    "id": "airnow-monitors",
    "kind": "capability",
    "fn": "airNowMonitors",
    "name": "AirNow monitoring-site readings in bounds",
    "tags": [
      "air",
      "present",
      "bounds"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "airnow"
    ],
    "returns": "AirMonitor[]",
    "query": [
      "bounds",
      "maxAgeMs"
    ]
  },
  {
    "id": "storm-reports",
    "kind": "capability",
    "fn": "stormReports",
    "name": "Local storm reports for NWS offices",
    "tags": [
      "alerts",
      "past",
      "present",
      "bounds",
      "areas"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "iem"
    ],
    "returns": "StormReport[]",
    "query": [
      "offices",
      "bounds",
      "hours",
      "padDeg"
    ]
  },
  {
    "id": "river-gauge",
    "kind": "capability",
    "fn": "riverGauge",
    "name": "NWPS river gauge stage and flood category",
    "tags": [
      "water",
      "present",
      "station"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "nwps"
    ],
    "returns": "RiverGauge",
    "query": [
      "station"
    ]
  },
  {
    "id": "river-gauges",
    "kind": "capability",
    "fn": "riverGauges",
    "name": "NWPS river gauges and flood forecasts in bounds",
    "tags": [
      "water",
      "present",
      "future",
      "bounds"
    ],
    "basis": [
      "observed",
      "estimated"
    ],
    "providers": [
      "nwps"
    ],
    "returns": "RiverFloodGauge[]",
    "query": [
      "bounds",
      "maxAgeMs"
    ]
  },
  {
    "id": "water-gauges",
    "kind": "capability",
    "fn": "waterGauges",
    "name": "USGS continuous water readings in bounds",
    "tags": [
      "water",
      "present",
      "bounds"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "usgsWater"
    ],
    "returns": "WaterGauge[]",
    "query": [
      "bounds",
      "apiKey",
      "skipWells",
      "skipIds"
    ]
  },
  {
    "id": "bike-stations",
    "kind": "capability",
    "fn": "gbfsStations",
    "name": "GBFS bike-share station availability",
    "tags": [
      "transit",
      "present",
      "bounds",
      "station"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "gbfs"
    ],
    "returns": "BikeStation[]",
    "query": [
      "infoUrl",
      "statusUrl",
      "bounds"
    ]
  }
] as const;
