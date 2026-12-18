import { scenarioLabel, type AnalogData, type AnalogSettings } from "./analogs";
import styles from "./analogs.module.css";

export function AnalogSettingsForm({
  data,
  settings,
  onChange,
}: {
  data: AnalogData | null;
  settings: AnalogSettings;
  onChange: (settings: AnalogSettings) => void;
}) {
  return (
    <div className={styles.settings}>
      <label>
        Target period
        <select
          value={settings.period}
          disabled={!data}
          onChange={(event) =>
            onChange({ ...settings, period: event.target.value })
          }
        >
          {Object.keys(data?.analogs[settings.scenario] ?? {}).map((period) => (
            <option key={period}>{period}</option>
          ))}
        </select>
      </label>
      <label>
        Scenario
        <select
          value={settings.scenario}
          disabled={!data}
          onChange={(event) => {
            const scenario = event.target.value;
            const periods = Object.keys(data?.analogs[scenario] ?? {});
            onChange({
              ...settings,
              scenario,
              period: periods.includes(settings.period)
                ? settings.period
                : periods[0],
            });
          }}
        >
          {Object.keys(data?.analogs ?? {}).map((scenario) => (
            <option key={scenario} value={scenario}>
              {scenarioLabel(scenario)}
            </option>
          ))}
        </select>
      </label>
      <label>
        Number of matches
        <select
          value={settings.count}
          onChange={(event) =>
            onChange({ ...settings, count: Number(event.target.value) })
          }
        >
          {[1, 3, 5, 10].map((count) => (
            <option key={count}>{count}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
