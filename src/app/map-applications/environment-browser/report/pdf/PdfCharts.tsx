import { G, Line, Rect, Svg, Text } from "@react-pdf/renderer";

import {
  baselineDifference,
  chartDomain,
  formatReportValue,
  sampleStatus,
  type PdfIndicator,
} from "../build-report";

const ink = "#243b36";
const colors: Record<string, string> = {
  historical: "#496d83",
  ssp370: "#bd702c",
  ssp585: "#99475f",
};
const text = { fontFamily: "ReportSans", fontSize: 10, fill: ink };

export function PdfClimateChart({ indicator }: { indicator: PdfIndicator }) {
  const { samples } = indicator;
  const [min, max] = chartDomain(indicator, samples);
  const classes = indicator.map.classifications ?? [];
  const left = 48;
  const right =
    640 -
    (classes.length
      ? Math.max(...classes.map((item) => item.label.length)) * 6 + 18
      : 20);
  const top = 25,
    bottom = 225;
  const y = (value: number) =>
    bottom - ((value - min) / (max - min)) * (bottom - top);
  const step = (right - left) / Math.max(samples.length, 1);
  const ticks = classes.length
    ? [
        ...new Set([
          min,
          max,
          ...classes.flatMap((item) =>
            [item.min, item.max].filter(
              (value): value is number => value != null,
            ),
          ),
        ]),
      ]
    : Array.from({ length: 5 }, (_, i) => min + ((max - min) * i) / 4);

  return (
    <Svg viewBox="0 0 640 330" width={515} height={266}>
      <Text x={left} y={13} style={text}>
        {indicator.map.unit ?? "Index (0–100)"}
      </Text>
      {classes.map((item, index) => {
        const low = Math.max(min, item.min ?? min);
        const high = Math.min(max, item.max ?? max);
        return high > low ? (
          <G key={item.label}>
            <Rect
              x={left}
              y={y(high)}
              width={right - left}
              height={y(low) - y(high)}
              fill={index % 2 ? "#e1e9e9" : "#eef1f4"}
            />
            <Text x={right + 10} y={(y(low) + y(high)) / 2 + 3} style={text}>
              {item.label}
            </Text>
          </G>
        ) : null;
      })}
      {ticks.map((tick) => (
        <G key={tick}>
          <Line
            x1={left}
            x2={right}
            y1={y(tick)}
            y2={y(tick)}
            stroke="#d0d8d5"
            strokeWidth={0.7}
          />
          <Text x={left - 7} y={y(tick) + 3} textAnchor="end" style={text}>
            {formatReportValue(tick)}
          </Text>
        </G>
      ))}
      <Line
        x1={left}
        x2={right}
        y1={y(0)}
        y2={y(0)}
        stroke={ink}
        strokeWidth={0.8}
      />
      {samples.map((sample, index) => {
        const x = left + step * (index + 0.5);
        const value = sample.status === "ok" ? sample.value : null;
        const difference = baselineDifference(sample, samples);
        const scenario =
          sample.scenarioId === "historical"
            ? "Historical"
            : (sample.scenarioId
                ?.toUpperCase()
                .replace("SSP370", "SSP3-7.0")
                .replace("SSP585", "SSP5-8.5") ?? "");
        return (
          <G key={sample.url}>
            {value != null && (
              <Rect
                x={x - Math.min(30, step * 0.28)}
                y={Math.min(y(0), y(value))}
                width={Math.min(60, step * 0.56)}
                height={Math.max(0.5, Math.abs(y(0) - y(value)))}
                fill={colors[sample.scenarioId ?? ""] ?? "#487d70"}
              />
            )}
            <Text
              x={x}
              y={
                value == null
                  ? y(0) - 8
                  : value >= 0
                    ? Math.max(23, y(value) - 6)
                    : Math.min(bottom + 12, y(value) + 13)
              }
              textAnchor="middle"
              style={{ ...text, fontSize: value == null ? 8 : 10 }}
            >
              {sampleStatus(sample)}
            </Text>
            <Text x={x} y={bottom + 29} textAnchor="middle" style={text}>
              {scenario}
            </Text>
            <Text x={x} y={bottom + 45} textAnchor="middle" style={text}>
              {sample.periodId ?? ""}
            </Text>
            <Text x={x} y={bottom + 62} textAnchor="middle" style={text}>
              {difference == null
                ? ""
                : `Δ ${difference > 0 ? "+" : ""}${formatReportValue(difference)}`}
            </Text>
          </G>
        );
      })}
      {samples.some(
        (sample) => baselineDifference(sample, samples) != null,
      ) && (
        <Text x={left} y={bottom + 90} style={text}>
          Δ change from historical baseline ({indicator.map.unit ?? "index"})
        </Text>
      )}
    </Svg>
  );
}

export function PdfEcosystemChart({
  indicators,
}: {
  indicators: PdfIndicator[];
}) {
  const left = 205,
    right = 560,
    top = 16,
    rowHeight = 43;
  const bottom = top + indicators.length * rowHeight;
  const values = indicators.flatMap(({ samples }) =>
    samples[0]?.status === "ok" ? [samples[0].value] : [],
  );
  const min = Math.min(0, ...values),
    max = Math.max(100, ...values);
  const x = (value: number) =>
    left + ((value - min) / (max - min)) * (right - left);
  return (
    <Svg
      viewBox={`0 0 640 ${bottom + 38}`}
      width={515}
      height={((bottom + 38) * 515) / 640}
    >
      {[0, 25, 50, 75, 100].map((tick) => (
        <G key={tick}>
          <Line
            x1={x(tick)}
            x2={x(tick)}
            y1={top - 6}
            y2={bottom - 7}
            stroke="#d0d8d5"
            strokeWidth={0.7}
          />
          <Text x={x(tick)} y={bottom + 10} textAnchor="middle" style={text}>
            {tick}
          </Text>
        </G>
      ))}
      {indicators.map((indicator, index) => {
        const sample = indicator.samples[0];
        const y = top + index * rowHeight;
        return (
          <G key={indicator.id}>
            <Text x={left - 12} y={y + 16} textAnchor="end" style={text}>
              {indicator.name}
            </Text>
            <Rect
              x={x(0)}
              y={y}
              width={x(100) - x(0)}
              height={25}
              fill="#eaf1ee"
            />
            {sample.status === "ok" ? (
              <G>
                <Rect
                  x={Math.min(x(0), x(sample.value))}
                  y={y}
                  width={Math.abs(x(sample.value) - x(0))}
                  height={25}
                  fill="#487d70"
                />
                <Text x={right + 10} y={y + 16} style={text}>
                  {sampleStatus(sample, 0)}
                </Text>
              </G>
            ) : (
              <Text x={left + 8} y={y + 16} style={text}>
                {sampleStatus(sample)}
              </Text>
            )}
          </G>
        );
      })}
      <Text
        x={(left + right) / 2}
        y={bottom + 30}
        textAnchor="middle"
        style={text}
      >
        Index (0–100)
      </Text>
    </Svg>
  );
}
