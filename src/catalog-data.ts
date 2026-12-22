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
    "air": "https://air-quality-api.open-meteo.com/v1/air-quality",
    "marine": "https://marine-api.open-meteo.com/v1/marine",
    "marineDocs": "https://open-meteo.com/en/docs/marine-weather-api"
  },
  "nws": {
    "citation": {
      "provider": "nws",
      "license": "public domain (US Government work)",
      "attribution": "NOAA National Weather Service",
      "url": "https://www.weather.gov/"
    },
    "observation": "https://api.weather.gov/stations/{station}/observations/latest",
    "alerts": "https://api.weather.gov/alerts/active",
    "alert": "https://api.weather.gov/alerts/{id}",
    "office": "https://www.weather.gov/{office}/"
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
    "significantWeek": "summary/significant_week.geojson",
    "volcanoNotifications": "https://volcanoes.usgs.gov/hans-public/api/notifications/recent"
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
    ],
    "world": [
      "https://firms.modaps.eosdis.nasa.gov/data/active_fire/noaa-20-viirs-c2/csv/J1_VIIRS_C2_Global_24h.csv",
      "https://firms.modaps.eosdis.nasa.gov/data/active_fire/noaa-21-viirs-c2/csv/J2_VIIRS_C2_Global_24h.csv",
      "https://firms.modaps.eosdis.nasa.gov/data/active_fire/modis-c6.1/csv/MODIS_C6_1_Global_24h.csv"
    ],
    "area": "https://firms.modaps.eosdis.nasa.gov/api/area/csv/{mapKey}/{dataset}/{area}/{dayRange}"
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
    "scales": "/products/noaa-scales.json",
    "auroraPage": "https://www.swpc.noaa.gov/products/aurora-30-minute-forecast"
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
    "stations": "https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations",
    "stationPage": "https://tidesandcurrents.noaa.gov/stationhome.html?id={station}",
    "ports": "https://tidesandcurrents.noaa.gov/ports/index.html?port={port}"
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
    "gauges": "https://api.water.noaa.gov/nwps/v1/gauges",
    "stageflowObserved": "https://api.water.noaa.gov/nwps/v1/gauges/{station}/stageflow/observed",
    "gaugePage": "https://water.noaa.gov/gauges/{station}"
  },
  "usgsWater": {
    "citation": {
      "provider": "usgs",
      "license": "public domain (US Government work)",
      "attribution": "U.S. Geological Survey",
      "url": "https://waterdata.usgs.gov/"
    },
    "latest": "https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items",
    "locations": "https://api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations/items",
    "sitePage": "https://waterdata.usgs.gov/monitoring-location/{site}/"
  },
  "gbfs": {
    "citation": {
      "provider": "gbfs",
      "license": "operator feed terms",
      "attribution": "GBFS",
      "url": "https://gbfs.org/"
    },
    "systems": {
      "bluebikes": {
        "info": "https://gbfs.lyft.com/gbfs/1.1/bos/en/station_information.json",
        "status": "https://gbfs.lyft.com/gbfs/1.1/bos/en/station_status.json",
        "page": "https://bluebikes.com/"
      },
      "bikeChattanooga": {
        "info": "https://chattanooga.publicbikesystem.net/customer/gbfs/v3.0/station_information",
        "status": "https://chattanooga.publicbikesystem.net/customer/gbfs/v3.0/station_status",
        "page": "https://bikechattanooga.com/"
      },
      "metroBikes": {
        "info": "https://gbfs.bcycle.com/1/bcycle_lametro/station_information.json",
        "status": "https://gbfs.bcycle.com/1/bcycle_lametro/station_status.json",
        "page": "https://bikeshare.metro.net/"
      },
      "bayWheels": {
        "info": "https://gbfs.lyft.com/gbfs/2.3/bay/en/station_information.json",
        "status": "https://gbfs.lyft.com/gbfs/2.3/bay/en/station_status.json",
        "page": "https://www.lyft.com/bikes/bay-wheels"
      },
      "santaCruzBcycle": {
        "info": "https://gbfs.bcycle.com/1/bcycle_santacruz/station_information.json",
        "status": "https://gbfs.bcycle.com/1/bcycle_santacruz/station_status.json",
        "page": "https://santacruz.bcycle.com/"
      },
      "careemBike": {
        "info": "https://careem.publicbikesystem.net/customer/gbfs/v3.0/station_information",
        "status": "https://careem.publicbikesystem.net/customer/gbfs/v3.0/station_status",
        "page": "https://www.careem.com/en-AE/careem-bike/"
      }
    }
  },
  "gtfsRt": {
    "citation": {
      "provider": "gtfsRt",
      "license": "operator feed terms",
      "attribution": "GTFS-realtime",
      "url": "https://gtfs.org/realtime/"
    }
  },
  "gtfs": {
    "citation": {
      "provider": "gtfs",
      "license": "operator feed terms",
      "attribution": "GTFS",
      "url": "https://gtfs.org/"
    },
    "agencies": {
      "carta": {
        "vehicles": "https://gocarta.s3.us-east-2.amazonaws.com/public/gtfs-rt/VehiclePositions.pb",
        "tripUpdates": "https://gocarta.s3.us-east-2.amazonaws.com/public/gtfs-rt/TripUpdates.pb",
        "zip": "https://raw.githubusercontent.com/gocarta/gtfs/refs/heads/master/gtfs_current.zip",
        "page": "https://www.gocarta.org/"
      },
      "culvercity": {
        "vehicles": "https://nextccbus.org/gtfsrt/vehicles",
        "zip": "https://web.culvercity.org/gtfs/gtfsexport.zip"
      },
      "metroBus": {
        "vehicles": "https://api.goswift.ly/real-time/lametro/gtfs-rt-vehicle-positions",
        "zip": "https://gitlab.com/LACMTA/gtfs_bus/-/raw/master/gtfs_bus.zip"
      },
      "metroRail": {
        "vehicles": "https://api.goswift.ly/real-time/lametro-rail/gtfs-rt-vehicle-positions",
        "zip": "https://gitlab.com/LACMTA/gtfs_rail/-/raw/master/gtfs_rail.zip"
      },
      "kcm": {
        "vehicles": "https://s3.amazonaws.com/kcm-alerts-realtime-prod/vehiclepositions.pb",
        "zip": "https://metro.kingcounty.gov/GTFS/google_transit.zip"
      },
      "soundtransit": {
        "vehicles": "https://feeds.sound-transit.continuousgtfs.io/vehicle_positions.pb",
        "zip": "https://www.soundtransit.org/GTFS-rail/40_gtfs.zip"
      },
      "passio": {
        "vehicles": "https://passio3.com/{slug}/passioTransit/gtfs/realtime/vehiclePositions",
        "zip": "https://passio3.com/{slug}/passioTransit/gtfs/google_transit.zip"
      },
      "bhi": {
        "zip": "https://www.nps.gov/external-resources/gtfs/boha/boston-harbor-islands-ferry.zip"
      },
      "csi": {
        "zip": "https://www.nps.gov/external-resources/gtfs/boha/cathleen-stone-island-ferry.zip"
      },
      "ptown": {
        "zip": "https://data.trilliumtransit.com/gtfs/baystatecruisecompany-ma-us/baystatecruisecompany-ma-us.zip"
      },
      "bart": {
        "tripUpdates": "https://api.bart.gov/gtfsrt/tripupdate.aspx",
        "zip": "https://www.bart.gov/dev/schedules/google_transit.zip",
        "page": "https://www.bart.gov/"
      },
      "muni": {
        "zip": "https://muni-gtfs.apps.sfmta.com/data/muni_gtfs-current.zip",
        "page": "https://www.sfmta.com/"
      },
      "mst": {
        "vehicles": "https://gtfs.mst.org/TMGTFSRealTimeWebService/Vehicle/VehiclePositions.pb",
        "tripUpdates": "https://gtfs.mst.org/TMGTFSRealTimeWebService/TripUpdate/TripUpdates.pb",
        "zip": "https://mst.org/google/google_transit.zip",
        "page": "https://mst.org/developer-resources/"
      },
      "scmtd": {
        "vehicles": "https://rt.scmetro.org/gtfsrt/vehicles",
        "tripUpdates": "https://rt.scmetro.org/gtfsrt/trips",
        "zip": "https://developer.scmetro.org/gtfs.zip",
        "page": "https://developer.scmetro.org/"
      },
      "delhiBuses": {
        "vehicles": "https://dts-backend.transportstack.in/api/dataset/otd/get-file?agency=delhi-buses&category=realtime_gtfs&filename=VehiclePositions.pb",
        "zip": "https://dts-backend.transportstack.in/api/dataset/otd/download-file?agency=delhi-buses&category=static_gtfs&filename=delhi_buses_static_gtfs_v1.zip",
        "page": "https://delhi.transportstack.in/"
      }
    }
  },
  "adsbFi": {
    "citation": {
      "provider": "adsbFi",
      "license": "personal, non-commercial use; cite and link adsb.fi",
      "attribution": "adsb.fi",
      "url": "https://adsb.fi/"
    },
    "point": "https://opendata.adsb.fi/api/v3/lat/{lat}/lon/{lon}/dist/{nm}"
  },
  "adsbLol": {
    "citation": {
      "provider": "adsbLol",
      "license": "ODbL 1.0",
      "attribution": "adsb.lol",
      "url": "https://adsb.lol/"
    },
    "point": "https://api.adsb.lol/v2/point/{lat}/{lon}/{nm}"
  },
  "openwaters": {
    "citation": {
      "provider": "openwaters",
      "license": "personal use",
      "attribution": "Open Waters",
      "url": "https://openwaters.io/"
    },
    "vessels": "https://ais.openwaters.io/v1/vessels"
  },
  "aishub": {
    "citation": {
      "provider": "aishub",
      "license": "contributor feed terms",
      "attribution": "AISHub",
      "url": "https://www.aishub.net/"
    },
    "ws": "https://data.aishub.net/ws.php"
  },
  "aisstream": {
    "citation": {
      "provider": "aisstream",
      "license": "API terms",
      "attribution": "AISStream",
      "url": "https://aisstream.io/"
    },
    "stream": "wss://stream.aisstream.io/v0/stream"
  },
  "inaturalist": {
    "citation": {
      "provider": "inaturalist",
      "license": "CC BY-NC unless the observer chose otherwise",
      "attribution": "iNaturalist",
      "url": "https://www.inaturalist.org/"
    },
    "observations": "https://api.inaturalist.org/v2/observations",
    "observationPage": "https://www.inaturalist.org/observations/{id}"
  },
  "ebird": {
    "citation": {
      "provider": "ebird",
      "license": "eBird API terms",
      "attribution": "eBird",
      "url": "https://ebird.org/"
    },
    "recent": "https://api.ebird.org/v2/data/obs/geo/recent",
    "notable": "https://api.ebird.org/v2/data/obs/geo/recent/notable",
    "hotspotPage": "https://ebird.org/hotspot/{id}"
  },
  "celestrak": {
    "citation": {
      "provider": "celestrak",
      "license": "CelesTrak terms",
      "attribution": "CelesTrak",
      "url": "https://celestrak.org/"
    },
    "gp": "https://celestrak.org/NORAD/elements/gp.php"
  },
  "jpl": {
    "citation": {
      "provider": "jpl",
      "license": "public domain (US Government work)",
      "attribution": "NASA/JPL CNEOS",
      "url": "https://cneos.jpl.nasa.gov/"
    },
    "cad": "https://ssd-api.jpl.nasa.gov/cad.api",
    "closeApproachPage": "https://cneos.jpl.nasa.gov/ca/"
  },
  "ndbc": {
    "citation": {
      "provider": "ndbc",
      "license": "public domain (US Government work)",
      "attribution": "NOAA National Data Buoy Center",
      "url": "https://www.ndbc.noaa.gov/"
    },
    "realtime": "https://www.ndbc.noaa.gov/data/realtime2/{station}.txt",
    "latest": "https://www.ndbc.noaa.gov/data/latest_obs/latest_obs.txt",
    "stations": "https://www.ndbc.noaa.gov/activestations.xml",
    "stationPage": "https://www.ndbc.noaa.gov/station_page.php?station={station}"
  },
  "neracoos": {
    "citation": {
      "provider": "neracoos",
      "license": "operator terms",
      "attribution": "NERACOOS",
      "url": "https://mariners.neracoos.org/"
    },
    "platforms": "https://buoybarn.neracoos.org/api/platforms/?format=json",
    "platformPage": "https://mariners.neracoos.org/platform/{id}",
    "skipIds": "^(440\\d\\d|BHBM3|IOSN3|CDIP\\d+)$"
  },
  "arcgis": {
    "citation": {
      "provider": "arcgis",
      "license": "publisher terms",
      "attribution": "ArcGIS",
      "url": "https://www.esri.com/"
    }
  },
  "caltrans": {
    "citation": {
      "provider": "caltrans",
      "license": "public domain (California public records)",
      "attribution": "Caltrans",
      "url": "https://cwwp2.dot.ca.gov/"
    },
    "lcs": "https://cwwp2.dot.ca.gov/data/d{district}/lcs/lcsStatusD{districtPadded}.json"
  },
  "cencoos": {
    "citation": {
      "provider": "cencoos",
      "license": "CeNCOOS / MBARI / Aquarium open data with attribution",
      "attribution": "CeNCOOS",
      "url": "https://erddap.cencoos.org/erddap/index.html"
    },
    "tabledap": "https://erddap.cencoos.org/erddap/tabledap"
  },
  "caBeaches": {
    "citation": {
      "provider": "caBeaches",
      "license": "Open Data Commons Attribution License",
      "attribution": "California State Water Resources Control Board",
      "url": "https://www.waterboards.ca.gov/water_issues/programs/beaches/"
    },
    "search": "https://publish.data.ca.gov/api/3/action/datastore_search",
    "stations": "98e628ff-d012-4982-ad32-b9f9ad8ab524",
    "samples": "7bd961cf-abe4-433b-8033-378161237ff3",
    "advisories": "d5cd6a23-829c-426d-a63e-689a55a3db9c",
    "page": "https://www.waterboards.ca.gov/water_issues/programs/beaches/"
  },
  "tdot": {
    "citation": {
      "provider": "tdot",
      "license": "Tennessee public records",
      "attribution": "TDOT SmartWay",
      "url": "https://smartway.tn.gov/"
    },
    "urlField": "events",
    "events": "https://spatial.tdot.tn.gov/ArcGIS/rest/services/Smartway/Smartway_Events/FeatureServer/0/query",
    "outFields": "ID,START_DATE,END_DATE,EVENT_TYPE,EVENT_SUBTYPE,DESCRIPTION,HAS_CLOSURE,CD_ROAD_NAMES,CD_DIRECTION,COUNTY_NAME"
  },
  "gdot": {
    "citation": {
      "provider": "gdot",
      "license": "Georgia public records",
      "attribution": "GDOT",
      "url": "https://www.511ga.org/"
    },
    "urlField": "live",
    "planned": "https://enterprisegis.dot.ga.gov/hosting/rest/services/GeoPI/EOC_TRAFFIC_LAYERS/MapServer/0/query",
    "live": "https://enterprisegis.dot.ga.gov/hosting/rest/services/GeoPI/EOC_TRAFFIC_LAYERS/MapServer/1/query",
    "outFields": "EVENT_ID,TYPE,SUBTYPE,STATUS,PRIMARY_ROAD,CROSS_ROAD,DIRECTION,START_TIME,END_TIME,DESCRIPTION,LANE_BLOCKED,COUNTY_NAME"
  },
  "chattanoogaPermits": {
    "citation": {
      "provider": "chattanoogaPermits",
      "license": "City of Chattanooga open GIS",
      "attribution": "City of Chattanooga",
      "url": "https://pwgis.chattanooga.gov/"
    },
    "urlField": "query",
    "query": "https://pwgis.chattanooga.gov/server/rest/services/Hosted/Permit_Locations_Public/FeatureServer/0/query",
    "outFields": "recordid,year,recordtype,council,zone,link",
    "orderByFields": "objectid DESC",
    "resultRecordCount": 400
  },
  "mtcMobilityHubs": {
    "citation": {
      "provider": "mtcMobilityHubs",
      "license": "MTC planning data, as-is",
      "attribution": "Metropolitan Transportation Commission",
      "url": "https://abag.ca.gov/technical-assistance/mobility-hubs-program-overview"
    },
    "urlField": "hubs",
    "hubs": "https://services3.arcgis.com/i2dkYWmb4wHvYPda/arcgis/rest/services/mtc_mobility_hubs_2020_updt/FeatureServer/0/query",
    "outFields": "OBJECTID,id_x,hub_type,eq_flag,clmt_score,system_typ,hct_stn_nm,raw_name,equity,typology,top_hubs,modhub",
    "resultRecordCount": 2000
  },
  "sf511": {
    "citation": {
      "provider": "sf511",
      "license": "511 SF Bay open data agreement",
      "attribution": "511.org",
      "url": "https://511.org/open-data/transit"
    },
    "vehicles": "https://api.511.org/transit/vehiclepositions?api_key={apiKey}&agency=RG",
    "zip": "https://api.511.org/transit/datafeeds?api_key={apiKey}&operator_id=RG"
  },
  "mbta": {
    "citation": {
      "provider": "mbta",
      "license": "MBTA developer terms",
      "attribution": "MBTA",
      "url": "https://www.mbta.com/"
    },
    "routes": "https://api-v3.mbta.com/routes",
    "vehicles": "https://api-v3.mbta.com/vehicles"
  },
  "mwra": {
    "citation": {
      "provider": "mwra",
      "license": "MWRA public pages",
      "attribution": "MWRA",
      "url": "https://www.mwra.com/"
    },
    "cso": "https://www.mwra.com/harbor/html/cso_reporting.htm",
    "reservoirs": "https://www.mwra.com/your-water-system/reservoirs-watersheds/water-supply-demand"
  },
  "ourAirports": {
    "citation": {
      "provider": "ourAirports",
      "license": "public domain",
      "attribution": "OurAirports",
      "url": "https://ourairports.com/"
    },
    "airports": "https://davidmegginson.github.io/ourairports-data/airports.csv"
  },
  "vrs": {
    "citation": {
      "provider": "vrs",
      "license": "CC0",
      "attribution": "Virtual Radar Server standing data",
      "url": "https://github.com/vradarserver/standing-data"
    },
    "airlines": "https://raw.githubusercontent.com/vradarserver/standing-data/main/airlines/schema-01/airlines.csv",
    "routes": "https://raw.githubusercontent.com/vradarserver/standing-data/main/routes/schema-01/{letter}/{icao}-all.csv"
  },
  "launchLibrary": {
    "citation": {
      "provider": "launchLibrary",
      "license": "Launch Library terms",
      "attribution": "The Space Devs",
      "url": "https://thespacedevs.com/"
    },
    "upcoming": "https://ll.thespacedevs.com/2.3.0/launches/upcoming/"
  },
  "ipaws": {
    "citation": {
      "provider": "ipaws",
      "license": "public domain (US Government work)",
      "attribution": "FEMA IPAWS",
      "url": "https://www.fema.gov/emergency-managers/practitioners/integrated-public-alert-warning-system"
    },
    "archive": "https://www.fema.gov/api/open/v1/IpawsArchivedAlerts"
  },
  "transitMatters": {
    "citation": {
      "provider": "transitMatters",
      "license": "TransitMatters terms",
      "attribution": "TransitMatters",
      "url": "https://dashboard.transitmatters.org/"
    },
    "slowZones": "https://dashboard.transitmatters.org/static/slowzones/all_slow.json"
  },
  "amtrak": {
    "citation": {
      "provider": "amtrak",
      "license": "Amtraker terms",
      "attribution": "Amtraker",
      "url": "https://amtraker.com/"
    },
    "trains": "https://api-v3.amtraker.com/v3/trains",
    "trainPage": "https://amtraker.com/trains/{train}"
  },
  "portWatch": {
    "citation": {
      "provider": "portWatch",
      "license": "IMF PortWatch terms",
      "attribution": "IMF PortWatch",
      "url": "https://portwatch.imf.org/"
    },
    "daily": "https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/Daily_Ports_Data/FeatureServer/0/query",
    "page": "https://portwatch.imf.org/pages/583d158755a04ef0933fa070f66e6d42"
  },
  "communityBoating": {
    "citation": {
      "provider": "communityBoating",
      "license": "Community Boating terms",
      "attribution": "Community Boating Inc",
      "url": "https://www.community-boating.org/"
    },
    "flag": "https://api.community-boating.org/api/flag"
  },
  "navcen": {
    "citation": {
      "provider": "navcen",
      "license": "public domain (US Government work)",
      "attribution": "U.S. Coast Guard Navigation Center",
      "url": "https://www.navcen.uscg.gov/"
    },
    "msi": "https://www.navcen.uscg.gov/sites/default/files/msi/",
    "msiPage": "https://www.navcen.uscg.gov/msi",
    "aton": "https://services9.arcgis.com/Fr5UUTVwNRJlXAkf/arcgis/rest/services/Aids_to_Navigation_Notices_-_Public/FeatureServer/"
  },
  "nefsc": {
    "citation": {
      "provider": "nefsc",
      "license": "public domain (US Government work)",
      "attribution": "NOAA Northeast Fisheries Science Center",
      "url": "https://www.fisheries.noaa.gov/"
    },
    "services": "https://services2.arcgis.com/C8EMgrsFcRFL6LrL/arcgis/rest/services/",
    "whalePage": "https://www.fisheries.noaa.gov/national/endangered-species-conservation/reducing-vessel-strikes-north-atlantic-right-whales"
  },
  "npsWebcams": {
    "citation": {
      "provider": "npsWebcams",
      "license": "public domain (US Government work)",
      "attribution": "National Park Service",
      "url": "https://www.nps.gov/"
    },
    "image": "https://www.nps.gov/webcams-{park}/{file}.jpeg",
    "page": "https://www.nps.gov/media/webcam/view.htm?id={id}"
  },
  "robots4whales": {
    "citation": {
      "provider": "robots4whales",
      "license": "WHOI terms",
      "attribution": "Woods Hole Oceanographic Institution",
      "url": "https://robots4whales.whoi.edu/"
    },
    "home": "https://website.whoi.edu/robots4whales/",
    "analysis": "https://dcs.whoi.edu/{dep}/{plat}_html/{plat}_manual_analysis_table_{ymd}.html",
    "platformPage": "https://dcs.whoi.edu/{dep}/{plat}.shtml"
  },
  "usaNpn": {
    "citation": {
      "provider": "usaNpn",
      "license": "USA-NPN data use policy",
      "attribution": "USA National Phenology Network",
      "url": "https://www.usanpn.org/"
    },
    "observations": "https://services.usanpn.org/npn_portal/observations/getSummarizedData.json",
    "maps": "https://www.usanpn.org/data/maps"
  },
  "argo": {
    "citation": {
      "provider": "argo",
      "license": "Argo data policy",
      "attribution": "Argo / Ifremer ERDDAP",
      "url": "https://argo.ucsd.edu/"
    },
    "floats": "https://erddap.ifremer.fr/erddap/tabledap/ArgoFloats.csv",
    "floatPage": "https://fleetmonitoring.euro-argo.eu/float/{id}"
  },
  "oceanGliders": {
    "citation": {
      "provider": "oceanGliders",
      "license": "IOOS terms",
      "attribution": "IOOS Glider DAC",
      "url": "https://gliders.ioos.us/"
    },
    "tabledap": "https://gliders.ioos.us/erddap/tabledap",
    "datasets": "https://gliders.ioos.us/erddap/tabledap/allDatasets.csv",
    "map": "https://gliders.ioos.us/map/?region=deployment:{id}"
  },
  "murSst": {
    "citation": {
      "provider": "murSst",
      "license": "public domain (US Government work)",
      "attribution": "NASA JPL MUR SST",
      "url": "https://coastwatch.pfeg.noaa.gov/"
    },
    "grid": "https://coastwatch.pfeg.noaa.gov/erddap/griddap/jplMURSST41.csv"
  },
  "ripeAtlas": {
    "citation": {
      "provider": "ripeAtlas",
      "license": "RIPE NCC terms",
      "attribution": "RIPE Atlas",
      "url": "https://atlas.ripe.net/"
    },
    "probes": "https://atlas.ripe.net/api/v2/probes/"
  },
  "ioda": {
    "citation": {
      "provider": "ioda",
      "license": "IODA terms",
      "attribution": "Georgia Tech IODA",
      "url": "https://ioda.inetintel.cc.gatech.edu/"
    },
    "api": "https://api.ioda.inetintel.cc.gatech.edu/v2",
    "outages": "https://api.ioda.inetintel.cc.gatech.edu/v2/outages/events",
    "signals": "https://api.ioda.inetintel.cc.gatech.edu/v2/signals/raw/{entityType}/{entityCode}",
    "regionPage": "https://ioda.inetintel.cc.gatech.edu/region/{region}",
    "countryPage": "https://ioda.inetintel.cc.gatech.edu/country/{country}",
    "asnPage": "https://ioda.inetintel.cc.gatech.edu/asn/{asn}"
  },
  "cloudflareRadar": {
    "citation": {
      "provider": "cloudflareRadar",
      "license": "Cloudflare Radar terms",
      "attribution": "Cloudflare Radar",
      "url": "https://radar.cloudflare.com/"
    },
    "outages": "https://api.cloudflare.com/client/v4/radar/annotations/outages",
    "outageCenter": "https://radar.cloudflare.com/outage-center"
  },
  "ripeStat": {
    "citation": {
      "provider": "ripeStat",
      "license": "RIPE NCC terms",
      "attribution": "RIPEstat",
      "url": "https://stat.ripe.net/"
    },
    "routing": "https://stat.ripe.net/data/routing-status/data.json",
    "asPage": "https://stat.ripe.net/{as}"
  },
  "peeringdb": {
    "citation": {
      "provider": "peeringdb",
      "license": "PeeringDB terms",
      "attribution": "PeeringDB",
      "url": "https://www.peeringdb.com/"
    },
    "facilities": "https://www.peeringdb.com/api/fac",
    "facilityPage": "https://www.peeringdb.com/fac/{id}"
  },
  "wspr": {
    "citation": {
      "provider": "wspr",
      "license": "WSPR.live terms",
      "attribution": "WSPR.live",
      "url": "https://wspr.live/"
    },
    "query": "https://db1.wspr.live/"
  },
  "openstreetmap": {
    "citation": {
      "provider": "openstreetmap",
      "license": "ODbL",
      "attribution": "OpenStreetMap contributors",
      "url": "https://www.openstreetmap.org/"
    },
    "changesets": "https://api.openstreetmap.org/api/0.6/changesets",
    "changesetPage": "https://www.openstreetmap.org/changeset/{id}"
  },
  "wikipedia": {
    "citation": {
      "provider": "wikipedia",
      "license": "CC BY-SA",
      "attribution": "Wikipedia",
      "url": "https://en.wikipedia.org/"
    },
    "api": "https://en.wikipedia.org/w/api.php",
    "page": "https://en.wikipedia.org/?curid={id}",
    "restSummary": "https://en.wikipedia.org/api/rest_v1/page/summary/{title}"
  },
  "commons": {
    "citation": {
      "provider": "commons",
      "license": "CC BY-SA",
      "attribution": "Wikimedia Commons",
      "url": "https://commons.wikimedia.org/"
    },
    "api": "https://commons.wikimedia.org/w/api.php",
    "filePath": "https://commons.wikimedia.org/wiki/Special:FilePath/{file}",
    "filePage": "https://commons.wikimedia.org/wiki/File:{file}"
  },
  "nowcoast": {
    "citation": {
      "provider": "nowcoast",
      "license": "public domain (US Government work)",
      "attribution": "NOAA nowCOAST",
      "url": "https://nowcoast.noaa.gov/"
    },
    "lightning": "https://nowcoast.noaa.gov/geoserver/lightning_detection/ows"
  },
  "tsunami": {
    "citation": {
      "provider": "tsunami",
      "license": "public domain (US Government work)",
      "attribution": "NOAA Tsunami Warning Centers",
      "url": "https://www.tsunami.gov/"
    },
    "atom": "https://www.tsunami.gov/events/xml/PAAQAtom.xml"
  },
  "sondehub": {
    "citation": {
      "provider": "sondehub",
      "license": "SondeHub terms",
      "attribution": "SondeHub",
      "url": "https://sondehub.org/"
    },
    "sondes": "https://api.v2.sondehub.org/sondes",
    "serialPage": "https://sondehub.org/{serial}"
  },
  "iris": {
    "citation": {
      "provider": "iris",
      "license": "IRIS terms",
      "attribution": "EarthScope IRIS",
      "url": "https://www.iris.edu/"
    },
    "stations": "https://service.iris.edu/fdsnws/station/1/query"
  },
  "tomtom": {
    "citation": {
      "provider": "tomtom",
      "license": "TomTom API terms",
      "attribution": "TomTom",
      "url": "https://www.tomtom.com/"
    },
    "flowTile": "https://api.tomtom.com/traffic/map/4/tile/flow/relative/{z}/{x}/{y}.pbf",
    "incidents": "https://api.tomtom.com/traffic/services/5/incidentDetails"
  },
  "here": {
    "citation": {
      "provider": "here",
      "license": "HERE API terms",
      "attribution": "HERE",
      "url": "https://www.here.com/"
    },
    "flow": "https://data.traffic.hereapi.com/v7/flow",
    "incidents": "https://data.traffic.hereapi.com/v7/incidents"
  },
  "massdot": {
    "citation": {
      "provider": "massdot",
      "license": "MassDOT terms",
      "attribution": "MassDOT",
      "url": "https://www.mass.gov/orgs/massachusetts-department-of-transportation"
    },
    "workZones": "https://api.massdot-swzm.com/api/v1/cwz/work-zone-feed"
  },
  "nrel": {
    "citation": {
      "provider": "nrel",
      "license": "NREL API terms",
      "attribution": "National Renewable Energy Laboratory",
      "url": "https://developer.nrel.gov/"
    },
    "stations": "https://developer.nlr.gov/api/alt-fuel-stations/v1/nearest.json"
  },
  "openchargemap": {
    "citation": {
      "provider": "openchargemap",
      "license": "Open Charge Map terms",
      "attribution": "Open Charge Map",
      "url": "https://openchargemap.org/"
    },
    "poi": "https://api.openchargemap.io/v3/poi/"
  },
  "brookline": {
    "citation": {
      "provider": "brookline",
      "license": "Town of Brookline public records",
      "attribution": "Town of Brookline",
      "url": "https://www.brooklinema.gov/"
    },
    "alertsRss": "https://www.brooklinema.gov/RSSFeed.aspx?ModID=63&CID=All-0",
    "events": "https://www.brooklinema.gov"
  },
  "bostonGov": {
    "citation": {
      "provider": "bostonGov",
      "license": "City of Boston open data",
      "attribution": "City of Boston",
      "url": "https://www.boston.gov/"
    },
    "jsonapi": "https://www.boston.gov/jsonapi/node/",
    "eventsRss": "https://www.boston.gov/rss/events",
    "noticesRss": "https://www.boston.gov/rss/public-notices",
    "newsRss": "https://www.boston.gov/rss/news",
    "zba": "https://www.boston.gov/departments/inspectional-services/zoning-board-appeal",
    "winter": "https://www.boston.gov/managing-winter-and-snow",
    "sweeping": "https://www.boston.gov/departments/public-works/street-sweeping-city"
  },
  "census": {
    "citation": {
      "provider": "census",
      "license": "public domain (US Government work)",
      "attribution": "U.S. Census Bureau",
      "url": "https://www.census.gov/"
    },
    "geocodeBatch": "https://geocoding.geo.census.gov/geocoder/locations/addressbatch",
    "acs5": "https://api.census.gov/data/{year}/acs/acs5",
    "pep": "https://api.census.gov/data/{vintage}/pep/components",
    "geocoder": "https://geocoding.geo.census.gov/geocoder/geographies/coordinates",
    "zipCentroids": "https://gist.githubusercontent.com/erichurst/7882666/raw/5bdc46db47d9515269ab12ed6fb2850377fd869e/US%2520Zip%2520Codes%2520from%25202013%2520Government%2520Data",
    "tigerZcta": "https://www2.census.gov/geo/tiger/TIGER{year}/ZCTA520/tl_{year}_us_zcta520.zip",
    "tigerCounty": "https://www2.census.gov/geo/tiger/TIGER{year}/COUNTY/tl_{year}_us_county.zip",
    "tigerState": "https://www2.census.gov/geo/tiger/TIGER{year}/STATE/tl_{year}_us_state.zip",
    "tigerPlace": "https://www2.census.gov/geo/tiger/TIGER{year}/PLACE/tl_{year}_{fp}_place.zip",
    "tigerTract": "https://www2.census.gov/geo/tiger/TIGER{year}/TRACT/tl_{year}_{fp}_tract.zip"
  },
  "cambridgeOpen": {
    "citation": {
      "provider": "cambridgeOpen",
      "license": "City of Cambridge open data",
      "attribution": "City of Cambridge",
      "url": "https://data.cambridgema.gov/"
    },
    "intersections": "https://data.cambridgema.gov/resource/7g3f-rtpe.json",
    "crashLog": "https://data.cambridgema.gov/d/h6fp-bp8s"
  },
  "cocorahs": {
    "citation": {
      "provider": "cocorahs",
      "license": "CoCoRaHS terms",
      "attribution": "CoCoRaHS",
      "url": "https://www.cocorahs.org/"
    },
    "reports": "https://data.cocorahs.org/export/exportreports.aspx"
  },
  "radnet": {
    "citation": {
      "provider": "radnet",
      "license": "public domain (US Government work)",
      "attribution": "EPA RadNet",
      "url": "https://www.epa.gov/radnet"
    },
    "csv": "https://radnet.epa.gov/cdx-radnet-rest/api/rest/csv/{year}/fixed/{state}/{site}"
  },
  "sensorCommunity": {
    "citation": {
      "provider": "sensorCommunity",
      "license": "ODbL",
      "attribution": "Sensor.Community",
      "url": "https://sensor.community/"
    },
    "area": "https://data.sensor.community/airrohr/v1/filter/area={lat},{lon},{km}"
  },
  "purpleair": {
    "citation": {
      "provider": "purpleair",
      "license": "PurpleAir API terms",
      "attribution": "PurpleAir",
      "url": "https://www2.purpleair.com/"
    },
    "sensors": "https://api.purpleair.com/v1/sensors"
  },
  "openaq": {
    "citation": {
      "provider": "openaq",
      "license": "OpenAQ terms",
      "attribution": "OpenAQ",
      "url": "https://openaq.org/"
    },
    "api": "https://api.openaq.org/v3",
    "latest": "https://api.openaq.org/v2/latest"
  },
  "airnowApi": {
    "citation": {
      "provider": "airnowApi",
      "license": "public domain (US Government work)",
      "attribution": "EPA AirNow",
      "url": "https://docs.airnowapi.org/"
    },
    "data": "https://www.airnowapi.org/aq/data/"
  },
  "phenocam": {
    "citation": {
      "provider": "phenocam",
      "license": "PhenoCam terms",
      "attribution": "PhenoCam Network",
      "url": "https://phenocam.nau.edu/"
    },
    "cameras": "https://phenocam.nau.edu/api/cameras/",
    "latest": "https://phenocam.nau.edu/data/latest/{id}.jpg",
    "site": "https://phenocam.nau.edu/webcam/sites/{id}/"
  },
  "bostonGroundwater": {
    "citation": {
      "provider": "bostonGroundwater",
      "license": "Boston Groundwater Trust terms",
      "attribution": "Boston Groundwater Trust",
      "url": "https://www.bostongroundwater.org/"
    },
    "wells": "https://services7.arcgis.com/d28nFfYG1m1OL0Al/arcgis/rest/services/Wells_public/FeatureServer"
  },
  "eia": {
    "citation": {
      "provider": "eia",
      "license": "public domain (US Government work)",
      "attribution": "U.S. Energy Information Administration",
      "url": "https://www.eia.gov/"
    },
    "api": "https://api.eia.gov/v2/{path}/data/"
  },
  "isoNe": {
    "citation": {
      "provider": "isoNe",
      "license": "ISO New England terms",
      "attribution": "ISO New England",
      "url": "https://www.iso-ne.com/"
    },
    "api": "https://webservices.iso-ne.com/api/v1.1"
  },
  "ticketmaster": {
    "citation": {
      "provider": "ticketmaster",
      "license": "Ticketmaster API terms",
      "attribution": "Ticketmaster",
      "url": "https://developer.ticketmaster.com/"
    },
    "events": "https://app.ticketmaster.com/discovery/v2/events.json"
  },
  "seatgeek": {
    "citation": {
      "provider": "seatgeek",
      "license": "SeatGeek API terms",
      "attribution": "SeatGeek",
      "url": "https://seatgeek.com/"
    },
    "events": "https://api.seatgeek.com/2/events"
  },
  "predicthq": {
    "citation": {
      "provider": "predicthq",
      "license": "PredictHQ API terms",
      "attribution": "PredictHQ",
      "url": "https://www.predicthq.com/"
    },
    "events": "https://api.predicthq.com/v1/events/"
  },
  "mlb": {
    "citation": {
      "provider": "mlb",
      "license": "MLB terms",
      "attribution": "MLB",
      "url": "https://www.mlb.com/"
    },
    "schedule": "https://statsapi.mlb.com/api/v1/schedule"
  },
  "nhl": {
    "citation": {
      "provider": "nhl",
      "license": "NHL terms",
      "attribution": "NHL",
      "url": "https://www.nhl.com/"
    },
    "scoreboard": "https://api-web.nhle.com/v1/scoreboard/{team}/now"
  },
  "nps": {
    "citation": {
      "provider": "nps",
      "license": "public domain (US Government work)",
      "attribution": "National Park Service",
      "url": "https://www.nps.gov/"
    },
    "events": "https://developer.nps.gov/api/v1/events"
  },
  "cambridgeGis": {
    "citation": {
      "provider": "cambridgeGis",
      "license": "City of Cambridge GIS",
      "attribution": "Cambridge GIS",
      "url": "https://www.cambridgema.gov/"
    },
    "publicArt": "https://raw.githubusercontent.com/cambridgegis/cambridgegis_data_landmark/main/Public_Art/LANDMARK_PublicArt.geojson"
  },
  "odin": {
    "citation": {
      "provider": "odin",
      "license": "ORNL ODIN terms",
      "attribution": "ORNL ODIN",
      "url": "https://ornl.opendatasoft.com/"
    },
    "outages": "https://ornl.opendatasoft.com/api/explore/v2.1/catalog/datasets/odin-real-time-outages-county"
  },
  "bwsc": {
    "citation": {
      "provider": "bwsc",
      "license": "BWSC public notices",
      "attribution": "Boston Water and Sewer Commission",
      "url": "https://www.bwsc.org/"
    },
    "rss": "https://www.bwsc.org/rss.xml"
  },
  "legistar": {
    "citation": {
      "provider": "legistar",
      "license": "Granicus Legistar terms",
      "attribution": "Legistar",
      "url": "https://webapi.legistar.com/"
    },
    "events": "https://webapi.legistar.com/v1/{client}/events"
  },
  "boston311": {
    "citation": {
      "provider": "boston311",
      "license": "City of Boston open data",
      "attribution": "BOS:311",
      "url": "https://311.boston.gov/"
    },
    "requests": "https://311.boston.gov/open311/v2/requests.json"
  },
  "bostonOpen": {
    "citation": {
      "provider": "bostonOpen",
      "license": "City of Boston open data",
      "attribution": "Analyze Boston",
      "url": "https://data.boston.gov/"
    },
    "sql": "https://data.boston.gov/api/3/action/datastore_search_sql",
    "crashes": "https://data.boston.gov/dataset/vision-zero-crash-records"
  },
  "tsa": {
    "citation": {
      "provider": "tsa",
      "license": "public domain (US Government work)",
      "attribution": "TSA",
      "url": "https://www.tsa.gov/"
    },
    "waits": "https://www.tsa.gov/api/checkpoint_waittime/v1/{airport}"
  },
  "faa": {
    "citation": {
      "provider": "faa",
      "license": "public domain (US Government work)",
      "attribution": "Federal Aviation Administration",
      "url": "https://www.faa.gov/"
    },
    "nasStatus": "https://nasstatus.faa.gov/",
    "airportStatus": "https://nasstatus.faa.gov/api/airport-status-information",
    "operationsPlan": "https://nasstatus.faa.gov/api/operations-plan",
    "tfrList": "https://tfr.faa.gov/tfrapi/getTfrList",
    "tfrShapes": "https://tfr.faa.gov/geoserver/TFR/ows",
    "tfrPage": "https://tfr.faa.gov/tfr3/?page=detail_{id}"
  },
  "atis": {
    "citation": {
      "provider": "atis",
      "license": "ATIS.info terms",
      "attribution": "ATIS.info",
      "url": "https://atis.info/"
    },
    "airport": "https://atis.info/api/{icao}"
  },
  "awcPirep": {
    "citation": {
      "provider": "awcPirep",
      "license": "public domain (US Government work)",
      "attribution": "NOAA Aviation Weather Center",
      "url": "https://aviationweather.gov/"
    },
    "pirep": "https://aviationweather.gov/api/data/pirep"
  },
  "spotTheStation": {
    "citation": {
      "provider": "spotTheStation",
      "license": "public domain (US Government work)",
      "attribution": "NASA Spot the Station",
      "url": "https://spotthestation.nasa.gov/"
    },
    "page": "https://spotthestation.nasa.gov/"
  },
  "tdGarden": {
    "citation": {
      "provider": "tdGarden",
      "license": "TD Garden terms",
      "attribution": "TD Garden",
      "url": "https://www.tdgarden.com/"
    },
    "rss": "https://www.tdgarden.com/events/rss"
  },
  "bochCenter": {
    "citation": {
      "provider": "bochCenter",
      "license": "Boch Center terms",
      "attribution": "Boch Center",
      "url": "https://www.bochcenter.org/"
    },
    "rss": "https://www.bochcenter.org/events/rss"
  },
  "sinclair": {
    "citation": {
      "provider": "sinclair",
      "license": "The Sinclair terms",
      "attribution": "The Sinclair",
      "url": "https://www.sinclaircambridge.com/"
    },
    "rss": "https://www.sinclaircambridge.com/events/rss"
  },
  "universalHub": {
    "citation": {
      "provider": "universalHub",
      "license": "Universal Hub terms",
      "attribution": "Universal Hub",
      "url": "https://www.universalhub.com/"
    },
    "rss": "https://www.universalhub.com/rss.xml"
  },
  "wbur": {
    "citation": {
      "provider": "wbur",
      "license": "WBUR terms",
      "attribution": "WBUR",
      "url": "https://www.wbur.org/"
    },
    "rss": "https://rss.wbur.org/news/rss"
  },
  "cambridgeDay": {
    "citation": {
      "provider": "cambridgeDay",
      "license": "Cambridge Day terms",
      "attribution": "Cambridge Day",
      "url": "https://www.cambridgeday.com/"
    },
    "rss": "https://www.cambridgeday.com/feed/"
  },
  "streetsblogMass": {
    "citation": {
      "provider": "streetsblogMass",
      "license": "StreetsblogMASS terms",
      "attribution": "StreetsblogMASS",
      "url": "https://mass.streetsblog.org/"
    },
    "rss": "https://mass.streetsblog.org/feed"
  },
  "bostonRestaurantTalk": {
    "citation": {
      "provider": "bostonRestaurantTalk",
      "license": "Boston Restaurant Talk terms",
      "attribution": "Boston Restaurant Talk",
      "url": "https://bostonrestaurants.blogspot.com/"
    },
    "rss": "https://bostonrestaurants.blogspot.com/feeds/posts/default?alt=rss"
  },
  "bpl": {
    "citation": {
      "provider": "bpl",
      "license": "Boston Public Library terms",
      "attribution": "Boston Public Library",
      "url": "https://www.bpl.org/"
    },
    "eventsRss": "https://bpl.bibliocommons.com/events/rss/all"
  },
  "greenway": {
    "citation": {
      "provider": "greenway",
      "license": "Rose Kennedy Greenway terms",
      "attribution": "Rose Kennedy Greenway Conservancy",
      "url": "https://www.rosekennedygreenway.org/"
    },
    "eventsRss": "https://www.rosekennedygreenway.org/events/feed/"
  },
  "localist": {
    "citation": {
      "provider": "localist",
      "license": "Localist / venue terms",
      "attribution": "Localist calendars",
      "url": "https://www.localist.com/"
    },
    "events": "https://{host}/api/2/events"
  },
  "trumba": {
    "citation": {
      "provider": "trumba",
      "license": "Trumba terms",
      "attribution": "Trumba",
      "url": "https://www.trumba.com/"
    },
    "calendar": "https://www.trumba.com/calendars/{id}.json"
  },
  "malden": {
    "citation": {
      "provider": "malden",
      "license": "City of Malden public records",
      "attribution": "City of Malden",
      "url": "https://www.cityofmalden.org/"
    },
    "events": "https://www.cityofmalden.org"
  },
  "arlington": {
    "citation": {
      "provider": "arlington",
      "license": "Town of Arlington public records",
      "attribution": "Town of Arlington",
      "url": "https://www.arlingtonma.gov/"
    },
    "meetingsRss": "https://www.arlingtonma.gov/Home/Components/RssFeeds/RssFeed/View?ctID=6&cateIDs="
  },
  "somerville": {
    "citation": {
      "provider": "somerville",
      "license": "City of Somerville public records",
      "attribution": "City of Somerville",
      "url": "https://www.somervillema.gov/"
    },
    "newsRss": "https://www.somervillema.gov/rss.xml"
  },
  "socrata": {
    "citation": {
      "provider": "socrata",
      "license": "publisher terms",
      "attribution": "Socrata",
      "url": "https://dev.socrata.com/"
    },
    "resource": "https://{host}/resource/{id}.json"
  },
  "collegeCalendar": {
    "citation": {
      "provider": "collegeCalendar",
      "license": "campus calendar terms",
      "attribution": "campus calendars",
      "url": "https://www.harvard.edu/"
    },
    "ics": "https://{host}/calendar.ashx/calendar.ics",
    "page": "https://{host}/calendar"
  },
  "harvardSquare": {
    "citation": {
      "provider": "harvardSquare",
      "license": "venue terms",
      "attribution": "Harvard Square",
      "url": "https://www.harvardsquare.com/"
    },
    "home": "https://www.harvardsquare.com"
  },
  "arnoldArboretum": {
    "citation": {
      "provider": "arnoldArboretum",
      "license": "venue terms",
      "attribution": "Arnold Arboretum",
      "url": "https://arboretum.harvard.edu/"
    },
    "home": "https://arboretum.harvard.edu"
  },
  "neaq": {
    "citation": {
      "provider": "neaq",
      "license": "venue terms",
      "attribution": "New England Aquarium",
      "url": "https://www.neaq.org/"
    },
    "home": "https://www.neaq.org"
  },
  "longy": {
    "citation": {
      "provider": "longy",
      "license": "venue terms",
      "attribution": "Longy School of Music",
      "url": "https://www.longy.edu/"
    },
    "home": "https://www.longy.edu"
  },
  "bostonLyricOpera": {
    "citation": {
      "provider": "bostonLyricOpera",
      "license": "venue terms",
      "attribution": "Boston Lyric Opera",
      "url": "https://blo.org/"
    },
    "home": "https://blo.org"
  },
  "mountAuburn": {
    "citation": {
      "provider": "mountAuburn",
      "license": "venue terms",
      "attribution": "Mount Auburn Cemetery",
      "url": "https://www.mountauburn.org/"
    },
    "home": "https://www.mountauburn.org"
  },
  "paulRevereHouse": {
    "citation": {
      "provider": "paulRevereHouse",
      "license": "venue terms",
      "attribution": "Paul Revere House",
      "url": "https://www.paulreverehouse.org/"
    },
    "home": "https://www.paulreverehouse.org"
  },
  "downtownBoston": {
    "citation": {
      "provider": "downtownBoston",
      "license": "venue terms",
      "attribution": "Downtown Boston",
      "url": "https://www.downtownboston.org/"
    },
    "home": "https://www.downtownboston.org"
  },
  "kendallSquare": {
    "citation": {
      "provider": "kendallSquare",
      "license": "venue terms",
      "attribution": "Kendall Square Association",
      "url": "https://kendallsquare.org/"
    },
    "home": "https://kendallsquare.org"
  },
  "sowa": {
    "citation": {
      "provider": "sowa",
      "license": "venue terms",
      "attribution": "SoWa Boston",
      "url": "https://www.sowaboston.com/"
    },
    "home": "https://www.sowaboston.com"
  },
  "everett": {
    "citation": {
      "provider": "everett",
      "license": "City of Everett public records",
      "attribution": "City of Everett",
      "url": "https://cityofeverett.com/"
    },
    "home": "https://cityofeverett.com"
  },
  "sofi": {
    "citation": {
      "provider": "sofi",
      "license": "SoFi Stadium terms",
      "attribution": "SoFi Stadium",
      "url": "https://www.sofistadium.com/"
    },
    "event": "https://www.sofistadium.com/events/detail/{id}"
  },
  "chp": {
    "citation": {
      "provider": "chp",
      "license": "public records (California)",
      "attribution": "California Highway Patrol",
      "url": "https://cad.chp.ca.gov/"
    },
    "cad": "https://cad.chp.ca.gov/"
  },
  "emsc": {
    "citation": {
      "provider": "emsc",
      "license": "EMSC open data",
      "attribution": "EMSC",
      "url": "https://www.emsc-csem.org/"
    },
    "fdsn": "https://www.seismicportal.eu/fdsnws/event/1/query"
  },
  "gdacs": {
    "citation": {
      "provider": "gdacs",
      "license": "GDACS terms of use",
      "attribution": "GDACS",
      "url": "https://www.gdacs.org/"
    },
    "search": "https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH"
  },
  "meteoalarm": {
    "citation": {
      "provider": "meteoalarm",
      "license": "MeteoAlarm open data",
      "attribution": "EUMETNET MeteoAlarm",
      "url": "https://www.meteoalarm.org/"
    },
    "warnings": "https://feeds.meteoalarm.org/api/v1/warnings/feeds-{country}",
    "geometry": [
      "https://raw.githubusercontent.com/KDE/foss-public-alert-server/master/foss_public_alert_server/alertHandler/data",
      "https://cdn.jsdelivr.net/gh/KDE/foss-public-alert-server@master/foss_public_alert_server/alertHandler/data"
    ]
  },
  "sourceCoop": {
    "citation": {
      "provider": "sourceCoop",
      "license": "dataset terms on Source Cooperative",
      "attribution": "Source Cooperative",
      "url": "https://source.coop/"
    },
    "list": "https://data.source.coop/{account}/",
    "object": "https://data.source.coop/{account}/{key}"
  },
  "glofas": {
    "citation": {
      "provider": "glofas",
      "license": "Copernicus EMS",
      "attribution": "Copernicus EMS GloFAS",
      "url": "https://www.globalfloods.eu/"
    },
    "wfs": "https://ows.globalfloods.eu/glofas-ows/ows.py"
  },
  "hurrevac": {
    "citation": {
      "provider": "hurrevac",
      "license": "HURREVAC advisory archive",
      "attribution": "HURREVAC",
      "url": "https://www.hurrevac.com/"
    },
    "account": "troyschmidt"
  },
  "nceiStormEvents": {
    "citation": {
      "provider": "nceiStormEvents",
      "license": "public domain (US Government work)",
      "attribution": "NOAA NCEI Storm Events",
      "url": "https://www.ncei.noaa.gov/access/storm-events-database"
    },
    "account": "earthgenome"
  },
  "thesportsdb": {
    "citation": {
      "provider": "thesportsdb",
      "license": "TheSportsDB terms",
      "attribution": "TheSportsDB",
      "url": "https://www.thesportsdb.com/"
    },
    "api": "https://www.thesportsdb.com/api/v1/json/{apiKey}/{path}"
  },
  "musicbrainz": {
    "citation": {
      "provider": "musicbrainz",
      "license": "CC0 (MusicBrainz core data)",
      "attribution": "MusicBrainz",
      "url": "https://musicbrainz.org/"
    },
    "ws": "https://musicbrainz.org/ws/2/{path}"
  },
  "safecastAir": {
    "citation": {
      "provider": "safecastAir",
      "license": "CC BY-NC",
      "attribution": "Safecast",
      "url": "https://safecast.org/"
    },
    "bucket": "safecastdata-us-west-2",
    "region": "us-west-2",
    "prefix": "ingest/prd/s3raw/"
  },
  "airnote": {
    "citation": {
      "provider": "airnote",
      "license": "CC0",
      "attribution": "Blues Airnote",
      "url": "https://airnote.live/"
    },
    "bucket": "blues-event-archive",
    "region": "us-east-1",
    "prefix": "airnote/"
  },
  "s3": {
    "citation": {
      "provider": "s3",
      "license": "bucket terms",
      "attribution": "Amazon S3",
      "url": "https://aws.amazon.com/s3/"
    },
    "region": "us-east-1",
    "list": "https://{bucket}.s3.{region}.amazonaws.com/",
    "object": "https://{bucket}.s3.{region}.amazonaws.com/{key}"
  },
  "worldpop": {
    "citation": {
      "provider": "worldpop",
      "license": "CC BY 4.0",
      "attribution": "WorldPop / University of Southampton",
      "url": "https://www.worldpop.org/"
    },
    "constrained": "https://data.worldpop.org/GIS/Population/Global_2000_2020_Constrained/{year}/BSGM/{iso3}/{iso3Lower}_ppp_{year}_constrained.tif"
  },
  "fcc": {
    "citation": {
      "provider": "fcc",
      "license": "public domain (US Government work)",
      "attribution": "Federal Communications Commission",
      "url": "https://www.fcc.gov/"
    },
    "tvQuery": "https://transition.fcc.gov/fcc-bin/tvq?state=&call=&city=&chan=2&cha2=69&serv=DTV&facid=&list=4&size=9",
    "fmQuery": "https://transition.fcc.gov/fcc-bin/fmq?state=&freq=88.0&fre2=107.9&serv=FM&facid=&list=4&size=9"
  },
  "mobilityDatabase": {
    "citation": {
      "provider": "mobilityDatabase",
      "license": "Mobility Database terms",
      "attribution": "MobilityData",
      "url": "https://mobilitydatabase.org/"
    },
    "feedsCsv": "https://files.mobilitydatabase.org/feeds_v2.csv"
  },
  "smartHubs": {
    "citation": {
      "provider": "smartHubs",
      "license": "SmartHubs open data platform terms",
      "attribution": "SmartHubs Open Data Platform",
      "url": "https://data.smartmobilityhubs.eu/"
    },
    "csv": "https://data.smartmobilityhubs.eu/wiki/Special:Ask/-5B-5BCategory:Semorg-2Dhub-5D-5D/-3FSemorg-2Dhub-2Dname-23ISO%3DName-20of-20Hub/-3FSemorg-2Dhub-2Ddescription-23ISO%3DShort-20Description/-3FSemorg-2Dhub-2Dcity-23ISO%3DCity/-3FSemorg-2Dhub-2Dcountry-23ISO%3DCountry/-3FSemorg-2Dhub-2Dcoordinates-23ISO%3DCoordinates/-3FSemorg-2Dhub-2Dnetwork-23ISO%3DNetworks/mainlabel%3D-2D/limit%3D1000/offset%3D0/format%3Dcsv/searchlabel%3D-3Ci-20class%3D%22fa-20fa-2Ddownload%22-3E-3C-2Fi-3E-20Download-20as-20CSV/default%3Dno-20entries-20so-20far%E2%80%A6/sep%3D-3B/filename%3DHubs.csv"
  },
  "lodes": {
    "citation": {
      "provider": "lodes",
      "license": "public domain (US Government work)",
      "attribution": "U.S. Census Bureau LEHD LODES",
      "url": "https://lehd.ces.census.gov/"
    },
    "wac": "https://lehd.ces.census.gov/data/lodes/LODES8/{state}/wac/{state}_wac_S000_JT00_{year}.csv.gz"
  },
  "irs": {
    "citation": {
      "provider": "irs",
      "license": "public domain (US Government work)",
      "attribution": "IRS Statistics of Income",
      "url": "https://www.irs.gov/statistics/soi-tax-stats-migration-data"
    },
    "countyInflow": "https://www.irs.gov/pub/irs-soi/countyinflow{vintage}.csv",
    "countyOutflow": "https://www.irs.gov/pub/irs-soi/countyoutflow{vintage}.csv"
  },
  "cdcSvi": {
    "citation": {
      "provider": "cdcSvi",
      "license": "public domain (US Government work)",
      "attribution": "CDC/ATSDR Social Vulnerability Index",
      "url": "https://www.atsdr.cdc.gov/placeandhealth/svi/"
    },
    "csv": "https://zenodo.org/records/14848086/files/SVI_2022_US.csv?download=1",
    "csvApi": "https://zenodo.org/api/records/14848086/files/SVI_2022_US.csv/content"
  },
  "tfl": {
    "citation": {
      "provider": "tfl",
      "license": "TfL Open Data",
      "attribution": "Transport for London",
      "url": "https://tfl.gov.uk/"
    },
    "bikePoint": "https://api.tfl.gov.uk/BikePoint",
    "bikePage": "https://tfl.gov.uk/modes/cycling/santander-cycles",
    "lineStatus": "https://api.tfl.gov.uk/Line/Mode/{modes}/Status",
    "statusPage": "https://tfl.gov.uk/tube-dlr-overground/status/",
    "defaultModes": "tube,dlr,overground,elizabeth-line,tram"
  },
  "metoffice": {
    "citation": {
      "provider": "metoffice",
      "license": "Crown copyright",
      "attribution": "Met Office",
      "url": "https://www.metoffice.gov.uk/"
    },
    "warningsRss": "https://www.metoffice.gov.uk/public/data/PWSCache/WarningsRSS/Region/{region}",
    "warningsPage": "https://www.metoffice.gov.uk/weather/warnings-and-advice/uk-warnings"
  },
  "eaFlood": {
    "citation": {
      "provider": "eaFlood",
      "license": "Open Government Licence v3.0",
      "attribution": "Environment Agency",
      "url": "https://environment.data.gov.uk/flood-monitoring/"
    },
    "latest": "https://environment.data.gov.uk/flood-monitoring/id/measures/{measure}/readings?latest",
    "stationPage": "https://environment.data.gov.uk/flood-monitoring/id/stations/{station}"
  },
  "uaeHolidays": {
    "citation": {
      "provider": "uaeHolidays",
      "license": "public government holiday list",
      "attribution": "UAE Government",
      "url": "https://u.ae/en/information-and-services/public-holidays-and-religious-affairs/public-holidays"
    }
  },
  "indiaHolidays": {
    "citation": {
      "provider": "indiaHolidays",
      "license": "public government holiday list",
      "attribution": "Government of India",
      "url": "https://dopt.gov.in/"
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
    "transit",
    "aviation",
    "sea",
    "wildlife",
    "civic",
    "roads",
    "internet"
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
    "id": "safecast-air",
    "kind": "capability",
    "fn": "safecastAir",
    "name": "Safecast Air PM readings near a point",
    "tags": [
      "air",
      "present",
      "point",
      "bounds"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "safecastAir",
      "airnote"
    ],
    "returns": "SafecastAirReading[]",
    "query": [
      "at",
      "bounds",
      "distanceM",
      "parameter"
    ]
  },
  {
    "id": "airnote",
    "kind": "capability",
    "fn": "airnote",
    "name": "Airnote PM readings near a point",
    "tags": [
      "air",
      "present",
      "point",
      "bounds"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "airnote"
    ],
    "returns": "SafecastAirReading[]",
    "query": [
      "at",
      "bounds",
      "distanceM",
      "parameter"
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
  },
  {
    "id": "vehicle-positions",
    "kind": "capability",
    "fn": "vehiclePositions",
    "name": "GTFS-realtime vehicle positions",
    "tags": [
      "transit",
      "present",
      "bounds"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "gtfsRt"
    ],
    "returns": "TransitVehicle[]",
    "query": [
      "url",
      "bounds"
    ]
  },
  {
    "id": "trip-updates",
    "kind": "capability",
    "fn": "tripUpdates",
    "name": "GTFS-realtime trip updates",
    "tags": [
      "transit",
      "present",
      "future"
    ],
    "basis": [
      "estimated"
    ],
    "providers": [
      "gtfsRt"
    ],
    "returns": "TransitTripUpdate[]",
    "query": [
      "url"
    ]
  },
  {
    "id": "gtfs-stops",
    "kind": "capability",
    "fn": "gtfsStops",
    "name": "GTFS stops from a published zip",
    "tags": [
      "transit",
      "present",
      "bounds"
    ],
    "basis": [
      "scheduled"
    ],
    "providers": [
      "gtfs"
    ],
    "returns": "GtfsStop[]",
    "query": [
      "url",
      "bounds"
    ]
  },
  {
    "id": "gtfs-routes",
    "kind": "capability",
    "fn": "gtfsRoutes",
    "name": "GTFS routes from a published zip",
    "tags": [
      "transit",
      "present"
    ],
    "basis": [
      "scheduled"
    ],
    "providers": [
      "gtfs"
    ],
    "returns": "GtfsRoute",
    "query": [
      "url"
    ]
  },
  {
    "id": "smart-hubs",
    "kind": "capability",
    "fn": "smartHubs",
    "name": "SmartHubs neighborhood mobility hubs",
    "tags": [
      "transit",
      "present",
      "bounds",
      "world"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "smartHubs"
    ],
    "returns": "MobilityHub[]",
    "query": [
      "bounds"
    ]
  },
  {
    "id": "aircraft-adsb-fi",
    "kind": "capability",
    "fn": "adsbFiAircraft",
    "name": "ADS-B aircraft around a point from adsb.fi",
    "tags": [
      "aviation",
      "present",
      "point"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "adsbFi"
    ],
    "returns": "AircraftSnapshot",
    "query": [
      "lat",
      "lon",
      "nm"
    ]
  },
  {
    "id": "aircraft-adsb-lol",
    "kind": "capability",
    "fn": "adsbLolAircraft",
    "name": "ADS-B aircraft around a point from adsb.lol",
    "tags": [
      "aviation",
      "present",
      "point"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "adsbLol"
    ],
    "returns": "AircraftSnapshot",
    "query": [
      "lat",
      "lon",
      "nm",
      "apiKey"
    ]
  },
  {
    "id": "vessels-openwaters",
    "kind": "capability",
    "fn": "openWatersVessels",
    "name": "AIS vessel snapshot from Open Waters",
    "tags": [
      "sea",
      "present",
      "bounds"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "openwaters"
    ],
    "returns": "Vessel[]",
    "query": [
      "bounds",
      "token"
    ]
  },
  {
    "id": "vessels-aishub",
    "kind": "capability",
    "fn": "aisHubVessels",
    "name": "AIS vessel snapshot from AISHub",
    "tags": [
      "sea",
      "present",
      "bounds"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "aishub"
    ],
    "returns": "Vessel[]",
    "query": [
      "bounds",
      "username"
    ]
  },
  {
    "id": "wildlife-inaturalist",
    "kind": "capability",
    "fn": "inaturalistObservations",
    "name": "Recent iNaturalist observations in bounds",
    "tags": [
      "wildlife",
      "past",
      "present",
      "bounds"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "inaturalist"
    ],
    "returns": "WildlifeObservation[]",
    "query": [
      "bounds",
      "days",
      "maxAgeMs"
    ]
  },
  {
    "id": "wildlife-ebird",
    "kind": "capability",
    "fn": "ebirdObservations",
    "name": "Recent eBird observations around a point",
    "tags": [
      "wildlife",
      "past",
      "present",
      "point",
      "bounds"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "ebird"
    ],
    "returns": "WildlifeObservation[]",
    "query": [
      "at",
      "tz",
      "apiKey",
      "bounds",
      "distKm"
    ]
  },
  {
    "id": "orbital-elements",
    "kind": "capability",
    "fn": "celestrakElements",
    "name": "CelesTrak general perturbations element sets",
    "tags": [
      "space",
      "present",
      "world"
    ],
    "basis": [
      "estimated"
    ],
    "providers": [
      "celestrak"
    ],
    "returns": "OrbitalElements[]",
    "query": [
      "groups",
      "maxAgeMs"
    ]
  },
  {
    "id": "close-approaches",
    "kind": "capability",
    "fn": "jplCloseApproaches",
    "name": "JPL near-Earth close approaches",
    "tags": [
      "space",
      "present",
      "future",
      "world"
    ],
    "basis": [
      "estimated"
    ],
    "providers": [
      "jpl"
    ],
    "returns": "CloseApproach[]",
    "query": [
      "days",
      "distMaxAu"
    ]
  },
  {
    "id": "upcoming-launches",
    "kind": "capability",
    "fn": "upcomingLaunches",
    "name": "Upcoming orbital launches",
    "tags": [
      "space",
      "future",
      "world"
    ],
    "basis": [
      "scheduled"
    ],
    "providers": [
      "launchLibrary"
    ],
    "returns": "Launch[]",
    "query": [
      "limit"
    ]
  },
  {
    "id": "ndbc-station",
    "kind": "capability",
    "fn": "ndbcStation",
    "name": "NDBC realtime observations for one station",
    "tags": [
      "sea",
      "present",
      "station"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "ndbc"
    ],
    "returns": "BuoyObservation[]",
    "query": [
      "station",
      "maxAgeMs"
    ]
  },
  {
    "id": "ndbc-latest",
    "kind": "capability",
    "fn": "ndbcLatest",
    "name": "Latest NDBC observations in bounds",
    "tags": [
      "sea",
      "present",
      "bounds"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "ndbc"
    ],
    "returns": "BuoyObservation[]",
    "query": [
      "bounds",
      "maxAgeMs",
      "skipIds"
    ]
  },
  {
    "id": "erddap-table",
    "kind": "capability",
    "fn": "erddapTable",
    "name": "ERDDAP tabledap rows",
    "tags": [
      "sea",
      "present"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "cencoos"
    ],
    "returns": "Record<string, string>[]",
    "query": [
      "dataset",
      "columns",
      "since"
    ]
  },
  {
    "id": "ckan-datastore",
    "kind": "capability",
    "fn": "ckanDatastoreSearch",
    "name": "CKAN datastore search rows",
    "tags": [
      "civic",
      "present"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "caBeaches"
    ],
    "returns": "Record<string, unknown>[]",
    "query": [
      "resource",
      "filters",
      "sort",
      "limit"
    ]
  },
  {
    "id": "neracoos-platforms",
    "kind": "capability",
    "fn": "neracoosPlatforms",
    "name": "NERACOOS platform observations",
    "tags": [
      "sea",
      "present",
      "bounds"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "neracoos"
    ],
    "returns": "PlatformObservation[]",
    "query": [
      "bounds",
      "maxAgeMs",
      "skipIds"
    ]
  },
  {
    "id": "arcgis-features",
    "kind": "capability",
    "fn": "arcgisFeatures",
    "name": "ArcGIS feature query",
    "tags": [
      "civic",
      "present",
      "bounds"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "arcgis"
    ],
    "returns": "GisFeature[]",
    "query": [
      "url",
      "source",
      "layer",
      "bounds"
    ]
  },
  {
    "id": "caltrans-closures",
    "kind": "capability",
    "fn": "caltransClosures",
    "name": "Caltrans lane and road closures",
    "tags": [
      "roads",
      "present",
      "future",
      "bounds"
    ],
    "basis": [
      "observed",
      "scheduled"
    ],
    "providers": [
      "caltrans"
    ],
    "returns": "RoadClosure[]",
    "query": [
      "url",
      "tz",
      "bounds"
    ]
  },
  {
    "id": "ipaws-alerts",
    "kind": "capability",
    "fn": "ipawsAlerts",
    "name": "Archived IPAWS alerts",
    "tags": [
      "alerts",
      "past",
      "present",
      "country"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "ipaws"
    ],
    "returns": "WeatherAlert[]",
    "query": [
      "days"
    ]
  },
  {
    "id": "our-airports",
    "kind": "primitive",
    "fn": "ourAirports",
    "name": "OurAirports medium and large airport sites",
    "tags": [
      "aviation",
      "present",
      "world"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "ourAirports"
    ],
    "returns": "AirportSite",
    "query": []
  },
  {
    "id": "vrs-airlines",
    "kind": "primitive",
    "fn": "vrsAirlines",
    "name": "Virtual Radar Server airline names",
    "tags": [
      "aviation",
      "present",
      "world"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "vrs"
    ],
    "returns": "string",
    "query": []
  },
  {
    "id": "vrs-routes",
    "kind": "primitive",
    "fn": "vrsAirlineRoutes",
    "name": "Virtual Radar Server callsign routes",
    "tags": [
      "aviation",
      "present",
      "world"
    ],
    "basis": [
      "scheduled"
    ],
    "providers": [
      "vrs"
    ],
    "returns": "string",
    "query": [
      "icao"
    ]
  },
  {
    "id": "ipaws-archive",
    "kind": "primitive",
    "fn": "fetchIpawsArchive",
    "name": "Raw OpenFEMA IPAWS archive page",
    "tags": [
      "alerts",
      "past",
      "present"
    ],
    "basis": [
      "observed",
      "historical"
    ],
    "providers": [
      "ipaws"
    ],
    "returns": "object",
    "query": [
      "filter",
      "skip",
      "top",
      "orderby",
      "select"
    ]
  },
  {
    "id": "safecast-measurements",
    "kind": "primitive",
    "fn": "fetchSafecastMeasurements",
    "name": "Raw Safecast measurement page",
    "tags": [
      "radiation",
      "present",
      "point"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "safecast"
    ],
    "returns": "object",
    "query": [
      "capturedAfter",
      "page",
      "limit",
      "at",
      "distanceM"
    ]
  },
  {
    "id": "firms-area-csv",
    "kind": "primitive",
    "fn": "fetchFirmsAreaCsv",
    "name": "FIRMS area CSV for a map key and dataset",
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
    "returns": "string",
    "query": [
      "mapKey",
      "dataset",
      "area",
      "dayRange",
      "startDate"
    ]
  },
  {
    "id": "emsc-fdsn",
    "kind": "primitive",
    "fn": "fetchEmscFdsn",
    "name": "Raw EMSC FDSN event query",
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
      "emsc"
    ],
    "returns": "object",
    "query": [
      "start",
      "end",
      "minMagnitude",
      "limit",
      "offset"
    ]
  },
  {
    "id": "usgs-volcano",
    "kind": "primitive",
    "fn": "fetchUsgsVolcanoNotifications",
    "name": "Raw USGS volcano notifications",
    "tags": [
      "hazards",
      "present"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "usgs"
    ],
    "returns": "object",
    "query": []
  },
  {
    "id": "gdacs-events",
    "kind": "primitive",
    "fn": "fetchGdacsEvents",
    "name": "Raw GDACS event-list page",
    "tags": [
      "hazards",
      "past",
      "present",
      "world"
    ],
    "basis": [
      "observed",
      "estimated"
    ],
    "providers": [
      "gdacs"
    ],
    "returns": "object",
    "query": [
      "fromDate",
      "toDate",
      "eventTypes",
      "pageSize",
      "pageNumber"
    ]
  },
  {
    "id": "openaq-latest",
    "kind": "primitive",
    "fn": "fetchOpenAqLatest",
    "name": "Raw OpenAQ latest measurements",
    "tags": [
      "air",
      "present",
      "world"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "openaq"
    ],
    "returns": "object",
    "query": [
      "parameter",
      "limit"
    ]
  },
  {
    "id": "meteoalarm-warnings",
    "kind": "primitive",
    "fn": "fetchMeteoAlarmWarnings",
    "name": "Raw MeteoAlarm country warnings",
    "tags": [
      "alerts",
      "present",
      "country"
    ],
    "basis": [
      "estimated"
    ],
    "providers": [
      "meteoalarm"
    ],
    "returns": "object",
    "query": [
      "country"
    ]
  },
  {
    "id": "arcgis-geojson",
    "kind": "primitive",
    "fn": "fetchArcgisGeoJson",
    "name": "Raw ArcGIS GeoJSON query",
    "tags": [
      "civic",
      "present",
      "bounds"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "arcgis"
    ],
    "returns": "object",
    "query": [
      "url",
      "where",
      "outFields",
      "resultRecordCount",
      "resultOffset"
    ]
  },
  {
    "id": "glofas-alerts",
    "kind": "primitive",
    "fn": "fetchGlofasAlerts",
    "name": "Raw GloFAS WFS flood alerts",
    "tags": [
      "hazards",
      "present",
      "world"
    ],
    "basis": [
      "estimated"
    ],
    "providers": [
      "glofas"
    ],
    "returns": "object",
    "query": []
  },
  {
    "id": "hurrevac-advisories",
    "kind": "primitive",
    "fn": "fetchHurrevacStormAdvisories",
    "name": "Raw HURREVAC storm advisory JSON",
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
      "hurrevac",
      "sourceCoop"
    ],
    "returns": "object",
    "query": [
      "stormId"
    ]
  },
  {
    "id": "storm-events-csv",
    "kind": "primitive",
    "fn": "fetchStormEventsCsv",
    "name": "NOAA storm-events CSV for one year",
    "tags": [
      "hazards",
      "past",
      "country"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "nceiStormEvents",
      "sourceCoop"
    ],
    "returns": "string",
    "query": [
      "year"
    ]
  },
  {
    "id": "sportsdb-json",
    "kind": "primitive",
    "fn": "fetchTheSportsDbJson",
    "name": "Raw TheSportsDB JSON",
    "tags": [
      "calendar",
      "past",
      "present",
      "future",
      "world"
    ],
    "basis": [
      "scheduled"
    ],
    "providers": [
      "thesportsdb"
    ],
    "returns": "object",
    "query": [
      "pathname",
      "apiKey"
    ]
  },
  {
    "id": "musicbrainz-events",
    "kind": "primitive",
    "fn": "fetchMusicBrainzEvents",
    "name": "MusicBrainz concert and festival search page",
    "tags": [
      "calendar",
      "past",
      "present",
      "country"
    ],
    "basis": [
      "scheduled"
    ],
    "providers": [
      "musicbrainz"
    ],
    "returns": "object",
    "query": [
      "year",
      "country",
      "limit",
      "offset"
    ]
  },
  {
    "id": "safecast-air-day",
    "kind": "primitive",
    "fn": "listSafecastAirDayKeys",
    "name": "Safecast Air ingest object keys for one day",
    "tags": [
      "air",
      "past",
      "present",
      "world"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "safecastAir"
    ],
    "returns": "string[]",
    "query": [
      "dayIso",
      "bucket",
      "prefix",
      "region"
    ]
  },
  {
    "id": "safecast-air-object",
    "kind": "primitive",
    "fn": "fetchSafecastAirObject",
    "name": "Raw Safecast Air ingest object text",
    "tags": [
      "air",
      "past",
      "present",
      "world"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "safecastAir"
    ],
    "returns": "string",
    "query": [
      "key",
      "bucket",
      "region"
    ]
  },
  {
    "id": "safecast-air-scan",
    "kind": "primitive",
    "fn": "safecastAirScanStartDay",
    "name": "Newest populated Safecast Air ingest day probe",
    "tags": [
      "air",
      "past",
      "present",
      "world"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "safecastAir"
    ],
    "returns": "string",
    "query": [
      "scanFrom",
      "earliestYear",
      "bucket",
      "prefix",
      "region"
    ]
  },
  {
    "id": "safecast-air-readings",
    "kind": "primitive",
    "fn": "safecastAirReadings",
    "name": "Safecast Air PM readings from the ingest archive",
    "tags": [
      "air",
      "past",
      "present",
      "world",
      "point",
      "bounds"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "safecastAir"
    ],
    "returns": "SafecastAirReading[]",
    "query": [
      "capturedAfter",
      "parameter",
      "maxObjects",
      "lookbackDays",
      "at",
      "bounds",
      "distanceM"
    ]
  },
  {
    "id": "airnote-month",
    "kind": "primitive",
    "fn": "listAirnoteMonthKeys",
    "name": "Airnote archive object keys for one month",
    "tags": [
      "air",
      "past",
      "present",
      "world"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "airnote"
    ],
    "returns": "string[]",
    "query": [
      "monthIso",
      "bucket",
      "prefix",
      "region"
    ]
  },
  {
    "id": "airnote-object",
    "kind": "primitive",
    "fn": "fetchAirnoteObject",
    "name": "Raw Airnote archive object JSON",
    "tags": [
      "air",
      "past",
      "present",
      "world"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "airnote"
    ],
    "returns": "object",
    "query": [
      "key",
      "bucket",
      "region"
    ]
  },
  {
    "id": "airnote-readings",
    "kind": "primitive",
    "fn": "airnoteReadings",
    "name": "Airnote PM readings from the event archive",
    "tags": [
      "air",
      "past",
      "present",
      "world",
      "point",
      "bounds"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "airnote"
    ],
    "returns": "SafecastAirReading[]",
    "query": [
      "capturedAfter",
      "parameter",
      "maxObjects",
      "at",
      "bounds",
      "distanceM"
    ]
  },
  {
    "id": "gtfs-zip",
    "kind": "primitive",
    "fn": "fetchGtfsZip",
    "name": "GTFS static zip bytes",
    "tags": [
      "transit",
      "present"
    ],
    "basis": [
      "scheduled"
    ],
    "providers": [
      "gtfs"
    ],
    "returns": "Buffer",
    "query": [
      "url",
      "agency",
      "slug"
    ]
  },
  {
    "id": "mobility-database-csv",
    "kind": "primitive",
    "fn": "fetchMobilityDatabaseCsv",
    "name": "Mobility Database feeds CSV",
    "tags": [
      "transit",
      "present",
      "world"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "mobilityDatabase"
    ],
    "returns": "string",
    "query": []
  },
  {
    "id": "meteoalarm-geometry",
    "kind": "primitive",
    "fn": "fetchMeteoAlarmAreaGeometry",
    "name": "MeteoAlarm area GeoJSON",
    "tags": [
      "alerts",
      "present",
      "areas"
    ],
    "basis": [
      "estimated"
    ],
    "providers": [
      "meteoalarm"
    ],
    "returns": "string",
    "query": [
      "kind",
      "code"
    ]
  },
  {
    "id": "zip-demographics",
    "kind": "capability",
    "fn": "zipDemographics",
    "name": "ACS 5-year demographics for a ZIP",
    "tags": [
      "civic",
      "past",
      "country"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "census"
    ],
    "returns": "ZipDemographics",
    "query": [
      "zip",
      "apiKey",
      "year"
    ]
  },
  {
    "id": "county-pep-migration",
    "kind": "capability",
    "fn": "countyPepMigration",
    "name": "Census PEP county net migration",
    "tags": [
      "civic",
      "past",
      "country"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "census"
    ],
    "returns": "CountyPepMigration[]",
    "query": [
      "apiKey",
      "vintage"
    ]
  },
  {
    "id": "county-acs-mobility",
    "kind": "capability",
    "fn": "countyAcsMobility",
    "name": "ACS B07003 county mobility",
    "tags": [
      "civic",
      "past",
      "country"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "census"
    ],
    "returns": "CountyAcsMobility[]",
    "query": [
      "apiKey",
      "year"
    ]
  },
  {
    "id": "county-irs-migration",
    "kind": "capability",
    "fn": "countyIrsMigration",
    "name": "IRS SOI county tax-return migration",
    "tags": [
      "civic",
      "past",
      "country"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "irs"
    ],
    "returns": "CountyIrsMigration[]",
    "query": [
      "vintage"
    ]
  },
  {
    "id": "county-lodes-jobs",
    "kind": "capability",
    "fn": "countyLodesJobs",
    "name": "LODES workplace jobs by county",
    "tags": [
      "civic",
      "past",
      "country"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "lodes"
    ],
    "returns": "CountyLodesJobs[]",
    "query": [
      "year",
      "states"
    ]
  },
  {
    "id": "svi-tracts",
    "kind": "capability",
    "fn": "sviTracts",
    "name": "CDC/ATSDR Social Vulnerability Index tracts",
    "tags": [
      "civic",
      "past",
      "country"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "cdcSvi"
    ],
    "returns": "SviTract[]",
    "query": []
  },
  {
    "id": "census-acs",
    "kind": "primitive",
    "fn": "fetchCensusAcs",
    "name": "Census ACS 5-year table",
    "tags": [
      "civic",
      "past",
      "country"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "census"
    ],
    "returns": "object",
    "query": [
      "get",
      "for",
      "in",
      "apiKey",
      "year"
    ]
  },
  {
    "id": "census-pep",
    "kind": "primitive",
    "fn": "fetchCensusPep",
    "name": "Census PEP components table",
    "tags": [
      "civic",
      "past",
      "country"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "census"
    ],
    "returns": "object",
    "query": [
      "get",
      "for",
      "in",
      "apiKey",
      "vintage"
    ]
  },
  {
    "id": "census-geocode",
    "kind": "primitive",
    "fn": "fetchCensusGeocode",
    "name": "Census tract geocoder for a coordinate",
    "tags": [
      "civic",
      "present",
      "point"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "census"
    ],
    "returns": "object",
    "query": [
      "lng",
      "lat"
    ]
  },
  {
    "id": "lodes-wac",
    "kind": "primitive",
    "fn": "fetchLodesWac",
    "name": "LODES workplace area characteristic gzip",
    "tags": [
      "civic",
      "past",
      "country"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "lodes"
    ],
    "returns": "Buffer",
    "query": [
      "stateAbbr",
      "year"
    ]
  },
  {
    "id": "irs-csv",
    "kind": "primitive",
    "fn": "fetchIrsCsv",
    "name": "IRS SOI county migration CSV",
    "tags": [
      "civic",
      "past",
      "country"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "irs"
    ],
    "returns": "string",
    "query": [
      "url"
    ]
  },
  {
    "id": "cdc-svi-csv",
    "kind": "primitive",
    "fn": "fetchCdcSviCsv",
    "name": "CDC/ATSDR Social Vulnerability Index US CSV",
    "tags": [
      "civic",
      "past",
      "country"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "cdcSvi"
    ],
    "returns": "string",
    "query": []
  },
  {
    "id": "worldpop-raster",
    "kind": "primitive",
    "fn": "fetchWorldPopRaster",
    "name": "WorldPop constrained population GeoTIFF",
    "tags": [
      "civic",
      "past",
      "country"
    ],
    "basis": [
      "estimated"
    ],
    "providers": [
      "worldpop"
    ],
    "returns": "Buffer",
    "query": [
      "iso3",
      "year"
    ]
  },
  {
    "id": "fcc-tv-query",
    "kind": "primitive",
    "fn": "fetchFccTvQuery",
    "name": "FCC nationwide DTV query export",
    "tags": [
      "civic",
      "present",
      "country"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "fcc"
    ],
    "returns": "string",
    "query": []
  },
  {
    "id": "fcc-fm-query",
    "kind": "primitive",
    "fn": "fetchFccFmQuery",
    "name": "FCC nationwide FM query export",
    "tags": [
      "civic",
      "present",
      "country"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "fcc"
    ],
    "returns": "string",
    "query": []
  },
  {
    "id": "internet-outages-cloudflare",
    "kind": "capability",
    "fn": "cloudflareRadarOutages",
    "name": "Cloudflare Radar internet outage annotations",
    "tags": [
      "internet",
      "past",
      "present",
      "country",
      "world"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "cloudflareRadar"
    ],
    "returns": "InternetOutage[]",
    "query": [
      "token",
      "location",
      "dateRange",
      "limit",
      "query"
    ]
  },
  {
    "id": "internet-outages-ioda",
    "kind": "capability",
    "fn": "iodaOutages",
    "name": "IODA internet outage events for a country, region, or ASN",
    "tags": [
      "internet",
      "past",
      "present",
      "country",
      "areas"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "ioda"
    ],
    "returns": "InternetOutage[]",
    "query": [
      "entityType",
      "entityCode",
      "hours",
      "limit"
    ]
  },
  {
    "id": "internet-signals-ioda",
    "kind": "capability",
    "fn": "iodaSignals",
    "name": "IODA reachability signals for a country, region, or ASN",
    "tags": [
      "internet",
      "present",
      "country",
      "areas"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "ioda"
    ],
    "returns": "InternetReachability",
    "query": [
      "entityType",
      "entityCode",
      "hours"
    ]
  },
  {
    "id": "internet-probes-atlas",
    "kind": "capability",
    "fn": "ripeAtlasProbes",
    "name": "RIPE Atlas probe connectivity in bounds",
    "tags": [
      "internet",
      "present",
      "bounds"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "ripeAtlas"
    ],
    "returns": "AtlasProbeCensus",
    "query": [
      "bounds"
    ]
  },
  {
    "id": "internet-routing-ripestat",
    "kind": "capability",
    "fn": "ripestatRouting",
    "name": "RIPEstat routing visibility for an ASN",
    "tags": [
      "internet",
      "present",
      "world"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "ripeStat"
    ],
    "returns": "RoutingVisibility",
    "query": [
      "asn"
    ]
  },
  {
    "id": "tfl-bike-points",
    "kind": "capability",
    "fn": "tflBikePoints",
    "name": "TfL BikePoint dock availability",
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
      "tfl"
    ],
    "returns": "BikeStation[]",
    "query": [
      "bounds"
    ]
  },
  {
    "id": "tfl-line-status",
    "kind": "capability",
    "fn": "tflLineStatus",
    "name": "TfL line status",
    "tags": [
      "transit",
      "present",
      "world"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "tfl"
    ],
    "returns": "LineStatus[]",
    "query": [
      "modes"
    ]
  },
  {
    "id": "metoffice-warnings",
    "kind": "capability",
    "fn": "metOfficeWarnings",
    "name": "Met Office regional warnings",
    "tags": [
      "alerts",
      "present",
      "world"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "metoffice"
    ],
    "returns": "WeatherAlert[]",
    "query": [
      "region"
    ]
  },
  {
    "id": "ea-flood-latest",
    "kind": "capability",
    "fn": "eaFloodLatest",
    "name": "Environment Agency latest flood-monitoring reading",
    "tags": [
      "water",
      "present",
      "station"
    ],
    "basis": [
      "observed"
    ],
    "providers": [
      "eaFlood"
    ],
    "returns": "FloodReading",
    "query": [
      "measure",
      "station"
    ]
  },
  {
    "id": "marine-sea-level",
    "kind": "capability",
    "fn": "marineSeaLevel",
    "name": "Open-Meteo marine sea level at a point",
    "tags": [
      "water",
      "present",
      "point"
    ],
    "basis": [
      "estimated"
    ],
    "providers": [
      "open-meteo"
    ],
    "returns": "MarineLevel",
    "query": [
      "at",
      "tz"
    ]
  },
  {
    "id": "listed-holidays",
    "kind": "capability",
    "fn": "listedHolidays",
    "name": "Published holiday tables for countries Nager.Date omits",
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
      "uaeHolidays",
      "indiaHolidays"
    ],
    "returns": "Holiday[]",
    "query": [
      "country",
      "year"
    ]
  },
  {
    "id": "ckan-sql",
    "kind": "primitive",
    "fn": "ckanDatastoreSql",
    "name": "CKAN datastore SQL rows",
    "tags": [
      "civic",
      "present",
      "world"
    ],
    "basis": [
      "historical"
    ],
    "providers": [
      "bostonOpen"
    ],
    "returns": "Record[]",
    "query": [
      "sql",
      "url"
    ]
  }
] as const;
