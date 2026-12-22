import { DuckDBConnection } from '@duckdb/node-api';

export interface GeoParquetWrite {
  geojsonPath: string;
  parquetPath: string;
  emptyColumns: string[];
  rowCount: number;
}

function sqlPath(path: string): string {
  return path.replaceAll("'", "''");
}

async function spatialConnection(): Promise<DuckDBConnection> {
  const conn = await DuckDBConnection.create();
  await conn.run('INSTALL spatial; LOAD spatial;');
  return conn;
}

/** Write a GeoParquet file with WKB geometry and a bbox covering column. */
export async function writeGeoParquet(write: GeoParquetWrite): Promise<void> {
  const conn = await spatialConnection();
  const parquet = sqlPath(write.parquetPath);
  if (write.rowCount === 0) {
    const cols = write.emptyColumns.map((name) => `"${name.replaceAll('"', '')}" VARCHAR`).join(', ');
    await conn.run(`CREATE TABLE empty (${cols}, geometry GEOMETRY, bbox STRUCT(xmin FLOAT, ymin FLOAT, xmax FLOAT, ymax FLOAT))`);
    await conn.run(`COPY empty TO '${parquet}' (FORMAT PARQUET, GEOPARQUET_VERSION 'V1')`);
    return;
  }
  const geojson = sqlPath(write.geojsonPath);
  await conn.run(`COPY (
    SELECT
      * EXCLUDE (geom, OGC_FID),
      geom AS geometry,
      {
        xmin: CAST(ST_XMin(geom) AS FLOAT),
        ymin: CAST(ST_YMin(geom) AS FLOAT),
        xmax: CAST(ST_XMax(geom) AS FLOAT),
        ymax: CAST(ST_YMax(geom) AS FLOAT)
      } AS bbox
    FROM ST_Read('${geojson}')
  ) TO '${parquet}' (FORMAT PARQUET, GEOPARQUET_VERSION 'V1')`);
}

export async function parquetRowCount(parquetPath: string): Promise<number> {
  const conn = await DuckDBConnection.create();
  const result = await conn.runAndReadAll(`SELECT count(*)::INTEGER AS n FROM '${sqlPath(parquetPath)}'`);
  const row = result.getRowObjectsJson()[0] as { n: number } | undefined;
  return row?.n ?? 0;
}
