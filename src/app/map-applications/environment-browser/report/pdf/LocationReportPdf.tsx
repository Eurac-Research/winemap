import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

import {
  locationReportTitle,
  sampleStatus,
  type PdfReportModel,
} from "../build-report";
import { PdfClimateChart, PdfEcosystemChart } from "./PdfCharts";

const labels = {
  topography: "Topography",
  climate: "Climate",
  "ecosystem-conditions": "Ecosystem conditions",
  "ecosystem-services": "Ecosystem services",
};
const styles = StyleSheet.create({
  page: {
    padding: 40,
    paddingBottom: 46,
    fontFamily: "ReportSans",
    fontSize: 10,
    color: "#243b36",
  },
  title: { fontSize: 20, fontWeight: 700, marginBottom: 4 },
  location: { fontSize: 10, color: "#53675e", marginBottom: 12 },
  category: { fontSize: 14, fontWeight: 700, marginTop: 16, marginBottom: 10 },
  indicator: { fontSize: 11, fontWeight: 700, marginBottom: 8 },
  chart: { marginBottom: 14 },
  terrain: {
    flexDirection: "row",
    flexWrap: "wrap",
    backgroundColor: "#f0f5f2",
    padding: 12,
  },
  terrainItem: { width: "50%", padding: 8 },
  terrainLabel: { fontSize: 9, color: "#53675e", marginBottom: 4 },
  terrainValue: { fontSize: 14, fontWeight: 700 },
  pageNumber: {
    position: "absolute",
    bottom: 22,
    left: 40,
    right: 40,
    textAlign: "right",
    fontSize: 8,
    color: "#53675e",
  },
});

/** Focus on the selected location and indicator values. */
export function LocationReportPdf({ model }: { model: PdfReportModel }) {
  return (
    <Document title={locationReportTitle(model.locationName)} language="en">
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>
          {locationReportTitle(model.locationName)}
        </Text>
        <Text style={styles.location}>
          Latitude {model.location.latitude.toFixed(5)}° · Longitude{" "}
          {model.location.longitude.toFixed(5)}°
        </Text>
        {model.sections.map(({ category, indicators }) => (
          <View key={category}>
            {category === "topography" ? (
              <View wrap={false}>
                <Text style={styles.category}>{labels[category]}</Text>
                <View style={styles.terrain}>
                  {indicators.map((indicator) => {
                    const sample = indicator.samples[0];
                    return (
                      <View key={indicator.id} style={styles.terrainItem}>
                        <Text style={styles.terrainLabel}>
                          {indicator.name}
                        </Text>
                        <Text style={styles.terrainValue}>
                          {sampleStatus(sample, 0)}
                          {sample.status === "ok"
                            ? ` ${indicator.map.unit ?? ""}${indicator.id === "aspect" ? " from north" : ""}`
                            : ""}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : category === "climate" ? (
              indicators.map((indicator, index) => (
                <View key={indicator.id} style={styles.chart} wrap={false}>
                  {index === 0 && (
                    <Text style={styles.category}>{labels[category]}</Text>
                  )}
                  <Text style={styles.indicator}>{indicator.name}</Text>
                  <PdfClimateChart indicator={indicator} />
                </View>
              ))
            ) : (
              Array.from(
                { length: Math.ceil(indicators.length / 12) },
                (_, index) => (
                  <View key={index} style={styles.chart} wrap={false}>
                    {index === 0 && (
                      <Text style={styles.category}>{labels[category]}</Text>
                    )}
                    <PdfEcosystemChart
                      indicators={indicators.slice(
                        index * 12,
                        (index + 1) * 12,
                      )}
                    />
                  </View>
                ),
              )
            )}
          </View>
        ))}
        <Text
          fixed
          style={styles.pageNumber}
          render={({ pageNumber, totalPages }) =>
            `${pageNumber} / ${totalPages}`
          }
        />
      </Page>
    </Document>
  );
}
