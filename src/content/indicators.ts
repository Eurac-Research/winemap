import { RAMPS } from "@/content/maps/color-ramps";

type RampKey = keyof typeof RAMPS;

export type AppId = "cartography" | "climate-explorer" | "environment-browser";

export type IndicatorCategory =
  | "climate"
  | "topography"
  | "ecosystem-services"
  | "ecosystem-conditions"
  | "vulnerability";

export type ClassificationBreak = {
  label: string;
  min?: number;
  max?: number;
};

export type IndicatorMapOption = {
  id: string;
  label: string;
  shortLabel?: string;
  /** Plain-language label for selection controls; label retains scientific detail. */
  displayLabel?: string;
};

export type IndicatorMapLayer = {
  url: string;
  scenarioId?: string;
  periodId?: string;
};

export type IndicatorMapConfig = {
  type: "cog";
  unit?: string;
  defaultRamp?: RampKey;
  displayRange: [number, number];
  classifications?: ClassificationBreak[];
  scenarios?: IndicatorMapOption[];
  periods?: IndicatorMapOption[];
  defaultScenarioId?: string;
  defaultPeriodId?: string;
  layers: IndicatorMapLayer[];
};

export type MetadataSegment = {
  text: string;
  href?: string;
  weight?: "normal" | "semibold" | "bold";
  style?: "normal" | "italic";
};

/** Inline formatting shared by metadata paragraphs, lists, tables and equations. */
export type MetadataInline = string | MetadataSegment[];

export type MetadataBlock =
  | { type: "paragraph"; content: MetadataInline }
  | { type: "heading"; text: string }
  | { type: "list"; ordered?: boolean; items: MetadataInline[] }
  | {
      type: "table";
      caption?: string;
      columns: string[];
      rows: MetadataInline[][];
    }
  | {
      type: "equation";
      expression: string;
      label: string;
      variables?: { symbol: string; meaning: string }[];
    };

export type IndicatorContact = {
  organisation: string;
  address: string;
  email?: string;
  phone?: string;
};

export type IndicatorMetadata = {
  /** Human-readable to support partial dates and source notes. */
  created?: string;
  description: MetadataBlock[];
  rationale: MetadataBlock[];
  inputData: MetadataBlock[];
  calculationProcess: MetadataBlock[];
  unit?: string;
  keywords: string[];
  spatial?: {
    resolution: string;
    representation: string;
    scope: string;
    referenceSystem: string;
  };
  contacts: IndicatorContact[];
  references: { citation: MetadataInline; href?: string }[];
};

export type Indicator = {
  id: string;
  category: IndicatorCategory;
  apps: AppId[];
  name: string;
  subtitle?: string;
  metadata: IndicatorMetadata;
  map?: IndicatorMapConfig;
};

export const INDICATOR_CATEGORY_LABELS: Record<IndicatorCategory, string> = {
  climate: "Climate",
  topography: "Topography",
  "ecosystem-services": "Ecosystem services",
  "ecosystem-conditions": "Ecosystem conditions",
  vulnerability: "Vulnerability",
};

export const INDICATOR_GLOSSARY_PATH = "/about/definitions";

export const getIndicatorGlossaryHref = (indicatorId?: string) =>
  indicatorId
    ? `${INDICATOR_GLOSSARY_PATH}#${indicatorId}`
    : INDICATOR_GLOSSARY_PATH;

const COG_DATA_BASE_URL = "https://pub-7fe518f63b9f4e28b80569979cc136fc.r2.dev";
const CARTOGRAPHY_COG_BASE_URL = `${COG_DATA_BASE_URL}`;
const CLIMATE_COG_BASE_URL = `${COG_DATA_BASE_URL}`;
const DEFAULT_ENVIRONMENT_RANGE: [number, number] = [0, 100];
const DEFAULT_CLIMATE_SCENARIO_ID = "historical";
const DEFAULT_CLIMATE_PERIOD_ID = "1981-2010";

export const CLIMATE_SCENARIOS = [
  {
    id: "historical",
    label: "Historical",
    shortLabel: "Historical",
    displayLabel: "Historical baseline",
  },
  {
    id: "ssp370",
    label: "SSP3-7.0",
    shortLabel: "SSP3-7.0",
    displayLabel: "High emissions",
  },
  {
    id: "ssp585",
    label: "SSP5-8.5",
    shortLabel: "SSP5-8.5",
    displayLabel: "Very high emissions",
  },
] as const satisfies readonly IndicatorMapOption[];

export const CLIMATE_PERIODS = [
  { id: "1981-2010", label: "1981-2010", shortLabel: "1981-2010" },
  {
    id: "2041-2070",
    label: "2041-2070",
    shortLabel: "2041-2070",
    displayLabel: "Mid-century",
  },
  {
    id: "2071-2100",
    label: "2071-2100",
    shortLabel: "2071-2100",
    displayLabel: "Late-century",
  },
] as const satisfies readonly IndicatorMapOption[];

type ClimateScenarioId = (typeof CLIMATE_SCENARIOS)[number]["id"];
type ClimatePeriodId = (typeof CLIMATE_PERIODS)[number]["id"];

function buildCartographyAssetUrl(assetId: string) {
  return `${CARTOGRAPHY_COG_BASE_URL}/${assetId}.tiff`;
}

function buildClimateAssetUrl(
  assetId: string,
  scenarioId: ClimateScenarioId,
  periodId: ClimatePeriodId,
) {
  const fileName =
    scenarioId === "historical"
      ? `${assetId}_${periodId}.tiff`
      : `${assetId}_${periodId}_${scenarioId}.tiff`;

  return `${CLIMATE_COG_BASE_URL}/${fileName}`;
}

type SingleLayerMapConfigInput = {
  assetId: string;
  unit?: string;
  defaultRamp?: RampKey;
  displayRange?: [number, number];
  classifications?: ClassificationBreak[];
};

type ScenarioMapConfigInput = {
  assetId: string;
  unit?: string;
  defaultRamp: RampKey;
  displayRange: [number, number];
  classifications?: ClassificationBreak[];
  scenarios: readonly IndicatorMapOption[];
  periods: readonly IndicatorMapOption[];
  defaultScenarioId?: string;
  defaultPeriodId?: string;
};

function createMapConfig(
  config: SingleLayerMapConfigInput | ScenarioMapConfigInput,
): IndicatorMapConfig {
  const baseConfig = {
    type: "cog" as const,
    unit: config.unit,
    defaultRamp: config.defaultRamp ?? "viridis",
    displayRange: config.displayRange ?? DEFAULT_ENVIRONMENT_RANGE,
    classifications: config.classifications,
  };

  if (!("scenarios" in config) || !("periods" in config)) {
    return {
      ...baseConfig,
      layers: [{ url: buildCartographyAssetUrl(config.assetId) }],
    };
  }

  return {
    ...baseConfig,
    scenarios: [...config.scenarios],
    periods: [...config.periods],
    defaultScenarioId: config.defaultScenarioId ?? DEFAULT_CLIMATE_SCENARIO_ID,
    defaultPeriodId: config.defaultPeriodId ?? DEFAULT_CLIMATE_PERIOD_ID,
    layers: [
      {
        scenarioId: "historical",
        periodId: "1981-2010",
        url: buildClimateAssetUrl(config.assetId, "historical", "1981-2010"),
      },
      {
        scenarioId: "ssp370",
        periodId: "2041-2070",
        url: buildClimateAssetUrl(config.assetId, "ssp370", "2041-2070"),
      },
      {
        scenarioId: "ssp370",
        periodId: "2071-2100",
        url: buildClimateAssetUrl(config.assetId, "ssp370", "2071-2100"),
      },
      {
        scenarioId: "ssp585",
        periodId: "2041-2070",
        url: buildClimateAssetUrl(config.assetId, "ssp585", "2041-2070"),
      },
      {
        scenarioId: "ssp585",
        periodId: "2071-2100",
        url: buildClimateAssetUrl(config.assetId, "ssp585", "2071-2100"),
      },
    ],
  };
}

export const Indicators: Indicator[] = [
  {
    id: "mean_temperature",
    name: "Temperature",
    category: "climate",
    apps: ["environment-browser"],
    subtitle: "Average annual temperature.",
    metadata: {
      created: "15 July 2025",
      description: [
        {
          type: "paragraph",
          content:
            "Annual mean temperature is the average air temperature recorded over a year at a specific location.",
        },
      ],
      rationale: [
        {
          type: "paragraph",
          content:
            "Annual mean temperature represents the overall thermal conditions of a location over time. Changes in temperature influence grape phenology and wine quality. This indicator allows straightforward comparison between regions and years.",
        },
      ],
      inputData: [
        {
          type: "paragraph",
          content:
            "CHELSA high-resolution monthly temperature data from 1981–2010 (Karger et al., 2017, 2021).",
        },
      ],
      calculationProcess: [
        {
          type: "paragraph",
          content:
            "The annual mean temperature is the sum of all temperature records for a given year divided by the number of records in that year.",
        },
      ],
      unit: "°C",
      keywords: [
        "Viticulture",
        "Phenology",
        "Temperature",
        "Thermal condition",
      ],
      spatial: {
        resolution: "~1 km (30 arc-seconds)",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3035",
      },
      contacts: [
        {
          organisation: "Universität Bayreuth",
          address: "Universitätsstraße 30, 95447 Bayreuth, Germany",
          email: "ecological.services@uni-bayreuth.de",
          phone: "+49 (0)921 / 55-2252",
        },
      ],
      references: [
        {
          citation:
            "Karger, D. N., Conrad, O., Böhner, J., Kawohl, T., Kreft, H., Soria-Auza, R. W., Zimmermann, N. E., Linder, H. P., & Kessler, M. (2017). Climatologies at high resolution for the earth’s land surface areas. Scientific Data, 4, 170122.",
          href: "https://doi.org/10.1038/sdata.2017.122",
        },
        {
          citation:
            "Karger, D. N., Conrad, O., Böhner, J., Kawohl, T., Kreft, H., Soria-Auza, R. W., Zimmermann, N. E., Linder, H. P., & Kessler, M. (2021). Climatologies at high resolution for the earth’s land surface areas. EnviDat.",
          href: "https://doi.org/10.16904/envidat.228",
        },
      ],
    },
    map: createMapConfig({
      assetId: "tmeanann",
      unit: "deg C",
      defaultRamp: "redblue",
      displayRange: [-5, 25],
      scenarios: CLIMATE_SCENARIOS,
      periods: CLIMATE_PERIODS,
    }),
  },
  {
    id: "precipitation_sum",
    name: "Precipitation",
    category: "climate",
    apps: ["environment-browser"],
    subtitle: "Annual precipitation sum.",
    metadata: {
      created: "15-07-2025",
      description: [
        {
          type: "paragraph",
          content:
            "The precipitation sum index describes the total accumulation of rain and snow that is available within a specific viticultural region over an entire year.",
        },
      ],
      rationale: [
        {
          type: "paragraph",
          content:
            "Precipitation sum is used to estimate the total water available in a region over an entire year.",
        },
      ],
      inputData: [
        {
          type: "paragraph",
          content:
            "CHELSA high resolution monthly precipitation data is used (Karger et al., 2017, 2021).",
        },
      ],
      calculationProcess: [
        {
          type: "paragraph",
          content:
            "The calculation process corresponds to the sum of precipitation data over the year.",
        },
      ],
      unit: "mm",
      keywords: ["Viticulture", "phenology", "precipitation", "sum"],
      spatial: {
        resolution: "~1 km (30 arc-seconds)",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3035",
      },
      contacts: [
        {
          organisation: "Universität Bayreuth",
          address: "Universitätsstraße 30, 95447 Bayreuth, Germany",
          email: "ecological.services@uni-bayreuth.de",
          phone: "+49 (0)921 / 55-2252",
        },
      ],
      references: [
        {
          citation:
            "Karger, D. N., Conrad, O., Böhner, J., Kawohl, T., Kreft, H., Soria-Auza, R. W., Zimmermann, N. E., Linder, H. P., & Kessler, M. (2017). Climatologies at high resolution for the earth’s land surface areas. Scientific Data 4, 170122.",
          href: "https://doi.org/10.1038/sdata.2017.122",
        },
        {
          citation:
            "Karger, D. N., Conrad, O., Böhner, J., Kawohl, T., Kreft, H., Soria-Auza, R. W., Zimmermann, N. E., Linder, H. P., & Kessler, M. (2021). Climatologies at high resolution for the earth’s land surface areas. EnviDat.",
          href: "https://doi.org/10.16904/envidat.228",
        },
      ],
    },
    map: createMapConfig({
      assetId: "psum",
      unit: "mm",
      defaultRamp: "viridis",
      displayRange: [0, 3000],
      scenarios: CLIMATE_SCENARIOS,
      periods: CLIMATE_PERIODS,
    }),
  },
  {
    id: "huglin",
    name: "Huglin Index",
    category: "climate",
    apps: ["environment-browser"],
    subtitle: "Thermal growing conditions and ripening suitability.",
    metadata: {
      created: "15-07-2025",
      description: [
        {
          type: "paragraph",
          content:
            "The Huglin Index describes the thermal conditions by looking at daily temperatures during the vegetation period (Tonietto & Carbonneau, 2004).",
        },
      ],
      rationale: [
        {
          type: "paragraph",
          content:
            "Thermal conditions during the vegetation period play a critical role for vine phenology. Changes in thermal conditions have significant impacts on the wine style that can be produced in a region as well as which varieties can be cultivated and where they can be grown.",
        },
      ],
      inputData: [
        {
          type: "paragraph",
          content:
            "CHELSA high resolution monthly temperature data from 1981-2010 is used (Karger et al., 2017, 2021).",
        },
      ],
      calculationProcess: [
        {
          type: "paragraph",
          content:
            "The Huglin Index sums temperature contributions over April–September, with a coefficient accounting for day length.",
        },
        {
          type: "equation",
          label: "Huglin Index",
          expression:
            "HI = ΣApril–September [((T − 10) + (Tmax − 10)) / 2] × d",
          variables: [
            {
              symbol: "T",
              meaning: "Mean air temperature (°C)",
            },
            {
              symbol: "Tmax",
              meaning: "Maximum air temperature (°C)",
            },
            {
              symbol: "d",
              meaning: "Day-length coefficient, from 1.02 to 1.06",
            },
          ],
        },
      ],
      unit: "°C·days",
      keywords: [
        "Viticulture",
        "phenology",
        "thermal condition",
        "vegetation period",
      ],
      spatial: {
        resolution: "~1 km (30 arc-seconds)",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3035",
      },
      contacts: [
        {
          organisation: "Universität Bayreuth",
          address: "Universitätsstraße 30, 95447 Bayreuth, Germany",
          email: "ecological.services@uni-bayreuth.de",
          phone: "+49 (0)921 / 55-2252",
        },
      ],
      references: [
        {
          citation:
            "Karger, D. N., Conrad, O., Böhner, J., Kawohl, T., Kreft, H., Soria-Auza, R. W., Zimmermann, N. E., Linder, H. P., & Kessler, M. (2017). Climatologies at high resolution for the earth’s land surface areas. Scientific Data 4, 170122.",
          href: "https://doi.org/10.1038/sdata.2017.122",
        },
        {
          citation:
            "Karger, D. N., Conrad, O., Böhner, J., Kawohl, T., Kreft, H., Soria-Auza, R. W., Zimmermann, N. E., Linder, H. P., & Kessler, M. (2021). Climatologies at high resolution for the earth’s land surface areas. EnviDat.",
          href: "https://doi.org/10.16904/envidat.228",
        },
        {
          citation:
            "Tonietto, J., & Carbonneau, A. (2004). A Multicriteria Climatic Classification System for Grape-Growing Regions Worldwide. Agricultural and Forest Meteorology 124 (1–2), 81–97.",
          href: "https://doi.org/10.1016/j.agrformet.2003.06.001",
        },
      ],
    },
    map: createMapConfig({
      assetId: "huglin",
      unit: "GDD",
      defaultRamp: "redblue",
      displayRange: [0, 3500],
      scenarios: CLIMATE_SCENARIOS,
      periods: CLIMATE_PERIODS,
      classifications: [
        { label: "Too cool", max: 1200 },
        { label: "Very cool", min: 1200, max: 1500 },
        { label: "Cool", min: 1500, max: 1800 },
        { label: "Temperate", min: 1800, max: 2100 },
        { label: "Warm temperate", min: 2100, max: 2400 },
        { label: "Warm", min: 2400, max: 2700 },
        { label: "Very warm", min: 2700, max: 3000 },
        { label: "Too hot", min: 3000 },
      ],
    }),
  },
  {
    id: "cool-night",
    name: "Cool Night Index",
    category: "climate",
    apps: ["environment-browser"],
    subtitle: "Night-time temperature during ripening.",
    metadata: {
      created: "15-07-2025",
      description: [
        {
          type: "paragraph",
          content:
            "The cool night index provides an estimate of temperature conditions during the grape ripening stage. The cool night index accounts for minimum temperatures during September (Tonietto & Carbonneau, 2004).",
        },
      ],
      rationale: [
        {
          type: "paragraph",
          content:
            "Grape composition at harvest, wine style and quality are influenced by the minimum temperatures during grape ripening. For instance, if minimum air temperatures during night become too high, sugar consumption in berries increases which in turn affects the concentration of flavor compounds.",
        },
      ],
      inputData: [
        {
          type: "paragraph",
          content:
            "CHELSA high resolution monthly temperature data from 1981-2010 is used (Karger et al., 2017, 2021).",
        },
      ],
      calculationProcess: [
        {
          type: "paragraph",
          content:
            "The index corresponds to the average daily minimum temperature in September.",
        },
      ],
      unit: "°C",
      keywords: [
        "Viticulture",
        "phenology",
        "temperature condition",
        "minimum temperatures",
      ],
      spatial: {
        resolution: "~1 km (30 arc-seconds)",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3035",
      },
      contacts: [
        {
          organisation: "Universität Bayreuth",
          address: "Universitätsstraße 30, 95447 Bayreuth, Germany",
          email: "ecological.services@uni-bayreuth.de",
          phone: "+49 (0)921 / 55-2252",
        },
      ],
      references: [
        {
          citation:
            "Karger, D. N., Conrad, O., Böhner, J., Kawohl, T., Kreft, H., Soria-Auza, R. W., Zimmermann, N. E., Linder, H. P., & Kessler, M. (2017). Climatologies at high resolution for the earth’s land surface areas. Scientific Data 4, 170122.",
          href: "https://doi.org/10.1038/sdata.2017.122",
        },
        {
          citation:
            "Karger, D. N., Conrad, O., Böhner, J., Kawohl, T., Kreft, H., Soria-Auza, R. W., Zimmermann, N. E., Linder, H. P., & Kessler, M. (2021). Climatologies at high resolution for the earth’s land surface areas. EnviDat.",
          href: "https://doi.org/10.16904/envidat.228",
        },
        {
          citation:
            "Tonietto, J., & Carbonneau, A. (2004). A Multicriteria Climatic Classification System for Grape-Growing Regions Worldwide. Agricultural and Forest Meteorology 124 (1–2), 81–97.",
          href: "https://doi.org/10.1016/j.agrformet.2003.06.001",
        },
      ],
    },
    map: createMapConfig({
      assetId: "cni",
      unit: "deg C",
      defaultRamp: "viridis",
      displayRange: [-5, 25],
      scenarios: CLIMATE_SCENARIOS,
      periods: CLIMATE_PERIODS,
      classifications: [
        { label: "Very cool", max: 12 },
        { label: "Cool", min: 12, max: 14 },
        { label: "Temperate", min: 14, max: 18 },
        { label: "Warm", min: 18 },
      ],
    }),
  },
  {
    id: "dryness-index",
    name: "Dryness Index",
    category: "climate",
    apps: ["environment-browser"],
    subtitle: "Soil water balance and drought pressure.",
    metadata: {
      created: "15-07-2025",
      description: [
        {
          type: "paragraph",
          content:
            "The dryness index quantifies the soil water availability for vine development, by estimating soil water reserves, precipitation, and potential evapotranspiration (Tonietto & Carbonneau, 2004).",
        },
      ],
      rationale: [
        {
          type: "paragraph",
          content:
            "Water is a critical factor for vine growth and berry ripening. For instance, a decrease in precipitation or an increase in temperature in areas with dry conditions (low dryness index) can put the vines under water stress. In contrast, areas with moist conditions (high dryness index) might experience positive consequences such as lower pathogen pressure from increased dryness.",
        },
      ],
      inputData: [
        {
          type: "paragraph",
          content:
            "CHELSA high resolution monthly temperature and precipitation data from 1981-2010 is used (Karger et al., 2017, 2021).",
        },
      ],
      calculationProcess: [
        {
          type: "paragraph",
          content:
            "The Dryness Index estimates the water balance from April to September. The PDF expresses the seasonal calculation using the following water-balance terms.",
        },
        {
          type: "equation",
          label: "Seasonal water balance",
          expression: "DI = ΣApril–September (W₀ + P − Tv − Es)",
          variables: [
            {
              symbol: "W₀",
              meaning:
                "Initial available soil water reserve in the first month; the preceding month's Dryness Index in subsequent months (mm)",
            },
            {
              symbol: "P",
              meaning: "Precipitation (mm)",
            },
            {
              symbol: "Tv",
              meaning: "Potential vineyard transpiration (mm)",
            },
            {
              symbol: "Es",
              meaning: "Direct evaporation from the soil (mm)",
            },
          ],
        },
        {
          type: "paragraph",
          content:
            "Potential vineyard transpiration and direct soil evaporation are assessed using the Thornthwaite method.",
        },
      ],
      unit: "mm",
      keywords: ["Viticulture", "temperature", "precipitation", "water stress"],
      spatial: {
        resolution: "~1 km (30 arc-seconds)",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3035",
      },
      contacts: [
        {
          organisation: "Universität Bayreuth",
          address: "Universitätsstraße 30, 95447 Bayreuth, Germany",
          email: "ecological.services@uni-bayreuth.de",
          phone: "+49 (0)921 / 55-2252",
        },
      ],
      references: [
        {
          citation:
            "Karger, D. N., Conrad, O., Böhner, J., Kawohl, T., Kreft, H., Soria-Auza, R. W., Zimmermann, N. E., Linder, H. P., & Kessler, M. (2017). Climatologies at high resolution for the earth’s land surface areas. Scientific Data 4, 170122.",
          href: "https://doi.org/10.1038/sdata.2017.122",
        },
        {
          citation:
            "Karger, D. N., Conrad, O., Böhner, J., Kawohl, T., Kreft, H., Soria-Auza, R. W., Zimmermann, N. E., Linder, H. P., & Kessler, M. (2021). Climatologies at high resolution for the earth’s land surface areas. EnviDat.",
          href: "https://doi.org/10.16904/envidat.228",
        },
        {
          citation:
            "Tonietto, J., & Carbonneau, A. (2004). A Multicriteria Climatic Classification System for Grape-Growing Regions Worldwide. Agricultural and Forest Meteorology 124 (1–2), 81–97.",
          href: "https://doi.org/10.1016/j.agrformet.2003.06.001",
        },
      ],
    },
    map: createMapConfig({
      assetId: "di",
      unit: "mm",
      defaultRamp: "inferno",
      displayRange: [-150, 200],
      scenarios: CLIMATE_SCENARIOS,
      periods: CLIMATE_PERIODS,
      classifications: [
        { label: "Very dry", max: -100 },
        { label: "Moderately dry", min: -100, max: 50 },
        { label: "Subhumid", min: 50, max: 150 },
        { label: "Humid", min: 150 },
      ],
    }),
  },
  {
    id: "exposure-index",
    name: "Exposure",
    category: "vulnerability",
    apps: [],
    subtitle: "The amount of climate change a system experiences.",
    metadata: {
      description: [
        {
          type: "paragraph",
          content:
            "Exposure refers to the extent and type of significant climate changes or events that a system experiences. As such, it describes the expected changes in climatic conditions in a particular area. This can include various aspects of weather and climate, from long-term shifts in average temperatures and rainfall to the occurrence of specific weather events. The level of exposure an area faces depends both on wider global climate change patterns and its specific geographical location. It focuses on the general trends and magnitude of these climatic shifts.",
        },
        {
          type: "paragraph",
          content:
            "For European wine regions, higher levels of climate exposure are frequently observed in Southern and Eastern European areas, particularly in mountainous terrains. This indicates that these regions are expected to experience more significant climatic changes. Conversely, regions influenced by strong oceanic climates or located at higher latitudes generally experience lower levels of exposure.",
        },
      ],
      rationale: [],
      inputData: [],
      calculationProcess: [],
      keywords: [],
      contacts: [],
      references: [],
    },
  },
  {
    id: "sensitivity-index",
    name: "Sensitivity",
    category: "vulnerability",
    apps: [],
    subtitle: "The degree to which a system is impacted by climate change.",
    metadata: {
      description: [
        {
          type: "paragraph",
          content:
            "Sensitivity is defined as the degree to which a system is influenced or affected by climate-related changes, whether positively or negatively. This impact can be direct, such as changes in the growth of certain plants due to temperature shifts, or indirect, like the damage caused by increased flooding. Not every part of a system will be affected in the same way by every climate stimulus. Essentially, it highlights how a system's unique characteristics determine its reaction to different climatic conditions.",
        },
        {
          type: "paragraph",
          content:
            "Many Southern European wine regions often show higher sensitivity to climate changes. This is frequently linked to a limited range of grape varieties or existing warm conditions that are already close to the optimal growing limits of cultivated varieties. However, areas with lower sensitivity can also be found in Southern Europe and some higher latitude regions exhibit increased sensitivity.",
        },
      ],
      rationale: [],
      inputData: [],
      calculationProcess: [],
      keywords: [],
      contacts: [],
      references: [],
    },
  },
  {
    id: "adaptive-capacity-index",
    name: "Adaptive Capacity",
    category: "vulnerability",
    apps: [],
    subtitle: "The ability of a system to adapt to climate change.",
    metadata: {
      description: [
        {
          type: "paragraph",
          content:
            "Adaptive capacity is the ability of a system to adjust to climate change, to reduce potential harm, take advantage of new opportunities, or manage the consequences. It shows a region's readiness and potential to successfully respond to a changing climate. This capacity is essential for developing and putting into practice effective strategies to deal with climate change. It may include a wide range of a region's resources and strengths, such as its financial stability, natural resources, physical infrastructure, social networks, and human knowledge and skills, all of which contribute to its ability to respond to climate impacts.",
        },
        {
          type: "paragraph",
          content:
            "European wine regions with elevated adaptive capacity are typically found in mountainous regions, particularly in the central-southern European alpine areas. This suggests these regions have a greater potential and readiness to adjust to climate change. In contrast, parts of central Southern Europe and Eastern Europe tend to have lower adaptive capacity. Many regions at higher latitudes generally fall into a moderate adaptive capacity range.",
        },
      ],
      rationale: [],
      inputData: [],
      calculationProcess: [],
      keywords: [],
      contacts: [],
      references: [],
    },
  },
  {
    id: "vulnerability",
    name: "Vulnerability",
    category: "vulnerability",
    apps: [],
    subtitle:
      "The susceptibility of a system to the negative effects of climate change.",
    metadata: {
      description: [
        {
          type: "paragraph",
          content:
            "Vulnerability describes how susceptible a system, such as a community, an environment, or an economy, is to the negative effects of climate change, including extreme weather and changing climate patterns. It provides an overall understanding of the expected level of negative effects on a system due to external pressures. When assessing vulnerability, experts consider how much a system is exposed to climate changes, how sensitive it is to those changes, and its ability to adapt. Vulnerability thus brings together the concepts of exposure, sensitivity, and adaptive capacity.",
        },
        {
          type: "paragraph",
          content:
            "Southern and Eastern European wine regions tend to show the highest vulnerability to climate change. This means these areas are considered most susceptible to negative climate impacts. Regions situated in cooler, higher latitude zones or certain mountainous areas often demonstrate lower to moderate levels of vulnerability.",
        },
      ],
      rationale: [],
      inputData: [],
      calculationProcess: [],
      keywords: [],
      contacts: [],
      references: [],
    },
  },
  {
    id: "dem",
    name: "Digital Elevation Model",
    category: "topography",
    apps: ["environment-browser"],
    subtitle: "Digital Elevation Model for Europe.",
    metadata: {
      description: [
        {
          type: "paragraph",
          content:
            "The Digital Elevation Model represents terrain elevation above sea level. It provides the topographic baseline used to derive terrain-related indicators such as slope, aspect, and potential solar radiation.",
        },
      ],
      rationale: [],
      inputData: [],
      calculationProcess: [],
      unit: "m",
      keywords: [],
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3035",
      },
      contacts: [
        {
          organisation: "Universität Bayreuth",
          address: "Universitätsstraße 30, 95447 Bayreuth, Germany",
          email: "ecological.services@uni-bayreuth.de",
          phone: "+49 (0)921 / 55-2252",
        },
      ],
      references: [],
    },
    map: createMapConfig({
      assetId: "dem",
      unit: "m",
      defaultRamp: "viridis",
      displayRange: [0, 4000],
    }),
  },
  {
    id: "aspect",
    name: "Aspect",
    category: "topography",
    apps: ["environment-browser"],
    subtitle: "Aspect derived from the Digital Elevation Model.",
    metadata: {
      description: [
        {
          type: "paragraph",
          content:
            "Aspect describes the compass direction that a terrain surface faces. In viticulture it is relevant because slope orientation influences incoming solar radiation, microclimate, evapotranspiration, and ripening conditions.",
        },
      ],
      rationale: [],
      inputData: [],
      calculationProcess: [],
      unit: "deg",
      keywords: [],
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3035",
      },
      contacts: [
        {
          organisation: "Universität Bayreuth",
          address: "Universitätsstraße 30, 95447 Bayreuth, Germany",
          email: "ecological.services@uni-bayreuth.de",
          phone: "+49 (0)921 / 55-2252",
        },
      ],
      references: [],
    },
    map: createMapConfig({
      assetId: "aspect",
      unit: "deg",
      defaultRamp: "viridis",
      displayRange: [0, 360],
    }),
  },
  {
    id: "slope",
    name: "Slope",
    category: "topography",
    apps: ["environment-browser"],
    subtitle: "Slope derived from the Digital Elevation Model.",
    metadata: {
      description: [
        {
          type: "paragraph",
          content:
            "Slope measures the steepness of terrain. It affects mechanization, erosion risk, drainage, solar exposure, and the practical management conditions of vineyard landscapes.",
        },
      ],
      rationale: [],
      inputData: [],
      calculationProcess: [],
      unit: "deg",
      keywords: [],
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3035",
      },
      contacts: [
        {
          organisation: "Universität Bayreuth",
          address: "Universitätsstraße 30, 95447 Bayreuth, Germany",
          email: "ecological.services@uni-bayreuth.de",
          phone: "+49 (0)921 / 55-2252",
        },
      ],
      references: [],
    },
    map: createMapConfig({
      assetId: "slope_degrees",
      unit: "deg",
      defaultRamp: "viridis",
      displayRange: [0, 20],
    }),
  },
  {
    id: "solar-radiation",
    name: "Solar Radiation",
    category: "topography",
    apps: ["environment-browser"],
    subtitle:
      "Potential Solar Radiation derived from the Digital Elevation Model.",
    metadata: {
      description: [
        {
          type: "paragraph",
          content:
            "Potential solar radiation estimates the amount of incoming solar energy that terrain can receive based on topography. It helps describe local growing conditions shaped by elevation, slope, and aspect.",
        },
      ],
      rationale: [],
      inputData: [],
      calculationProcess: [],
      unit: "kWh/m2",
      keywords: [],
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3035",
      },
      contacts: [
        {
          organisation: "Universität Bayreuth",
          address: "Universitätsstraße 30, 95447 Bayreuth, Germany",
          email: "ecological.services@uni-bayreuth.de",
          phone: "+49 (0)921 / 55-2252",
        },
      ],
      references: [],
    },
    map: createMapConfig({
      assetId: "solar_radiation",
      unit: "kWh/m2",
      defaultRamp: "viridis",
      displayRange: [0, 1500],
    }),
  },
  {
    id: "naturalness-index",
    name: "Naturalness",
    category: "ecosystem-conditions",
    apps: ["environment-browser"],
    subtitle:
      "Degree of naturalness based on land use intensity and ecological value.",
    metadata: {
      description: [
        {
          type: "paragraph",
          content:
            "The Naturalness indicator represents the degree to which landscapes are characterized by natural or semi-natural ecosystems as opposed to intensively used or artificial land uses. Natural and semi-natural areas play a fundamental role in maintaining biodiversity, ecological processes, and ecosystem resilience.",
        },
        {
          type: "paragraph",
          content:
            "Landscapes with higher naturalness typically provide more stable habitats, support greater species diversity, and enhance regulating ecosystem services such as pest control, pollination, and climate regulation. In agricultural regions, nearby natural areas can increase ecological resilience and adaptive capacity. The indicator is expressed on a 0–100 scale, where higher values indicate landscapes with a higher degree of naturalness and ecological integrity.",
        },
      ],
      rationale: [],
      inputData: [],
      calculationProcess: [
        {
          type: "paragraph",
          content:
            "The indicator is derived from a land use/land cover classification reclassified according to a seven-level hemeroby (naturalness) scale ranging from artificial to natural ecosystems (RÃ¼disser et al., 2012). The original classification was reversed to ensure that higher values correspond to higher naturalness. The classification was further enhanced by integrating Natura 2000 areas and High Nature Value (HNV) farmland, each contributing an additional score. The resulting values were standardized to a 0–100 index and mapped at 100 m spatial resolution.",
        },
      ],
      unit: "Dimensionless index (0–100)",
      keywords: [],
      created:
        "11-2024 under AGATA Project (Accessible ecoloGicAl daTA for resilient Viticulture)",
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3857",
      },
      contacts: [
        {
          organisation: "Eurac Research",
          address: "Viale Druso 1, 39100 Bolzano, Italy",
          email: "heidi.simion@eurac.edu",
        },
      ],
      references: [
        {
          citation:
            "RÃ¼disser, J., Tasser, E., & Tappeiner, U. (2012). Distance to natureâ€”a new biodiversity relevant environmental indicator set at the landscape level. Ecological Indicators, 15(1), 208-216 doi.org/10.1016/j.ecolind.2011.09.027",
          href: "https://doi.org/10.1016/j.ecolind.2011.09.027",
        },
        {
          citation:
            "EU, Copernicus Land Monitoring Service. (2019). European Environment Agency (EEA)-dataset: CORINE land cover-2018, version 2020_20u1. https://land.copernicus.eu/pan-european/corine-land-cover",
          href: "https://land.copernicus.eu/pan-european/corine-land-cover",
        },
        {
          citation:
            "European Environment Agency (EEA)-dataset: High Nature Value (HNV) farmland 2012 (100 m) accounting version, Nov. 2017. European Environment Agency. Available at https://www.eea.europa.eu/en/datahub/datahubitem-view/1bd26e8f-8ea0-45e0-b6bf-9ed2baff5d28?activeAccordion=1070000 (Accessed 11/2024) (eea_r_3035_100_m_hnv-farm-2012-acc_p_2012_v01_r00)",
          href: "https://www.eea.europa.eu/en/datahub/datahubitem-view/1bd26e8f-8ea0-45e0-b6bf-9ed2baff5d28?activeAccordion=1070000",
        },
        {
          citation:
            "European Environment Agency (EEA)-dataset: Natura 2000 (vector) - version 2017, Mar. 2018. European Environment Agency. Available at https://www.eea.europa.eu/en/datahub/datahubitem-view/6fc8ad2d-195d-40f4-bdec-576e7d1268e4?activeAccordion=1091667. (Accessed 11/2024) (eea_v_3035_100_k_natura2000_p_2022_v01_r00)",
          href: "https://www.eea.europa.eu/en/datahub/datahubitem-view/6fc8ad2d-195d-40f4-bdec-576e7d1268e4?activeAccordion=1091667",
        },
      ],
    },
    map: createMapConfig({ assetId: "naturalness_hemeroby" }),
  },
  {
    id: "distance-to-nature",
    name: "Land use integrity",
    category: "ecosystem-conditions",
    apps: ["environment-browser"],
    subtitle:
      "Degree of landscape integrity based on proximity to natural and near-natural habitats.",
    metadata: {
      description: [
        {
          type: "paragraph",
          content:
            "The Land Use Integrity indicator reflects the structural and ecological integrity of landscapes based on their proximity to natural and near-natural habitats. The spatial arrangement of ecosystems and their connectivity strongly influence biodiversity, ecological processes, and the provision of ecosystem services.",
        },
        {
          type: "paragraph",
          content:
            "Landscapes located closer to natural habitats tend to support higher species diversity, improved dispersal processes, and enhanced ecological resilience. Natural and semi-natural areas can function as refuges, stepping stones, and habitat corridors within otherwise intensively used landscapes. The indicator is expressed on a 0–100 scale, where higher values indicate higher land use integrity and closer proximity to natural habitats.",
        },
      ],
      rationale: [],
      inputData: [],
      calculationProcess: [
        {
          type: "paragraph",
          content:
            "The indicator is based on the distance-to-nature concept described by RÃ¼disser et al. (2012). It combines two components: (1) the degree of naturalness derived from land use classification and (2) the average distance to the nearest natural or near-natural habitat patch. Naturalness was classified using a seven-stage qualitative scale, and distances were calculated spatially for each raster cell. The combined index was transformed so that higher values represent higher landscape integrity (i.e., shorter distance to natural habitats). Results were standardized to a 0–100 scale and mapped at 100 m resolution.",
        },
      ],
      unit: "Dimensionless index (0–100)",
      keywords: [],
      created:
        "11-2024 under AGATA Project (Accessible ecoloGicAl daTA for resilient Viticulture)",
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3857",
      },
      contacts: [
        {
          organisation: "Eurac Research",
          address: "Viale Druso 1, 39100 Bolzano, Italy",
          email: "heidi.simion@eurac.edu",
        },
      ],
      references: [
        {
          citation:
            "RÃ¼disser, J., Tasser, E., & Tappeiner, U. (2012). Distance to natureâ€”a new biodiversity relevant environmental indicator set at the landscape level. Ecological Indicators, 15(1), 208-216 doi.org/10.1016/j.ecolind.2011.09.027",
          href: "https://doi.org/10.1016/j.ecolind.2011.09.027",
        },
        {
          citation:
            "EU, Copernicus Land Monitoring Service. (2019). European Environment Agency (EEA)-dataset: CORINE land cover-2018, version 2020_20u1. https://land.copernicus.eu/pan-european/corine-land-cover",
          href: "https://land.copernicus.eu/pan-european/corine-land-cover",
        },
      ],
    },
    map: createMapConfig({ assetId: "distancetonature" }),
  },
  {
    id: "landuse-diversity",
    name: "Land use diversity",
    category: "ecosystem-conditions",
    apps: ["environment-browser"],
    subtitle:
      "Landscape heterogeneity based on the diversity and distribution of land cover types.",
    metadata: {
      description: [
        {
          type: "paragraph",
          content:
            "The Land Use Diversity indicator represents the heterogeneity of landscapes in terms of the variety and relative distribution of land use and land cover classes. Landscape heterogeneity is widely recognized as an important factor supporting biodiversity, ecological stability, and multifunctionality.",
        },
        {
          type: "paragraph",
          content:
            "More diverse landscapes often provide a broader range of habitats and ecological niches, enhancing ecosystem functioning and resilience. Heterogeneous landscapes are also better able to support multiple ecosystem services simultaneously. The indicator is expressed on a 0–100 scale, where higher values indicate greater landscape complexity and diversity.",
        },
      ],
      rationale: [],
      inputData: [],
      calculationProcess: [
        {
          type: "paragraph",
          content:
            "Land use diversity was calculated at 100 m resolution using a diversity index that accounts for both richness (number of land use classes) and relative abundance (area coverage). Simpson-based diversity calculations were applied within a defined spatial unit (1 ha), using the proportion of each land use type relative to the total area. The resulting diversity values were standardized to a 0–100 index scale.",
        },
      ],
      unit: "Dimensionless index (0–100)",
      keywords: [],
      created:
        "11-2024 under AGATA Project (Accessible ecoloGicAl daTA for resilient Viticulture)",
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3857",
      },
      contacts: [
        {
          organisation: "Eurac Research",
          address: "Viale Druso 1, 39100 Bolzano, Italy",
          email: "heidi.simion@eurac.edu",
        },
      ],
      references: [
        {
          citation:
            "Comer D., Greene, S. (2015). The development and application of a land use diversity index for Oklahoma City, OK. Applied Geography, 60, 46-57 doi.org/10.1016/j.apgeog.2015.02.015",
          href: "https://doi.org/10.1016/j.apgeog.2015.02.015",
        },
        {
          citation:
            "EU, Copernicus Land Monitoring Service. (2019). European Environment Agency (EEA)-dataset: CORINE land cover-2018, version 2020_20u1. https://land.copernicus.eu/pan-european/corine-land-cover",
          href: "https://land.copernicus.eu/pan-european/corine-land-cover",
        },
      ],
    },
    map: createMapConfig({ assetId: "landuse_diversity_sh" }),
  },
  {
    id: "pollination",
    name: "Pollination",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle:
      "Relative potential for pollination service provision in agricultural areas.",
    metadata: {
      created:
        "11-2024 under AGATA Project (Accessible ecoloGicAl daTA for resilient Viticulture)",
      description: [
        {
          type: "paragraph",
          content:
            "The Pollination index describes the relative capacity of ecosystems to support insect pollination (Zulian et al. 2013).",
        },
      ],
      rationale: [
        {
          type: "paragraph",
          content:
            "Different habitats offer varying floral resources and nesting opportunities for wild bees. Variation in temperature and solar irradiance influence bee activity. Moreover, the pollinators activity decreases by increasing the distance from natural and semi-natural areas.",
        },
      ],
      inputData: [
        {
          type: "paragraph",
          content: "The indicator is calculated using the following datasets:",
        },
        {
          type: "list",
          items: [
            "The Land use/land cover map of the European Alps macro region (Marsoner et al., 2023).",
            "Climate data at 1 km spatial resolution for global land areas (Fick & Hijmans, 2017).",
            "Riparian Zones Status, 2018 (European Environment Agency, 2021).",
          ],
        },
      ],
      calculationProcess: [
        {
          type: "list",
          ordered: true,
          items: [
            "Score land-use classes for floral suitability (FS) and nesting availability (NA) following Zulian et al. (2013). Assign forest cores a score of zero for both.",
            "Integrate riparian areas, including a 30 m buffer around water bodies where the existing riparian layer is absent, and score them following Zulian et al. (2013). Assign artificial surfaces zero for both FS and NA following Vallecillo et al. (2018).",
            "Apply focal statistics to floral suitability using a circular 300 m neighbourhood and the SUM operation to represent the foraging range of solitary bees.",
            "Calculate relative pollinator abundance 1 as the average of potential foraging sites and nesting suitability.",
          ],
        },
        {
          type: "paragraph",
          content:
            "Calculate an activity index from solar irradiance and average minimum temperature for April–September.",
        },
        {
          type: "equation",
          label: "Pollinator activity",
          expression: "A (%) = −39.3 + 4.01 × Tblackglobe",
          variables: [
            {
              symbol: "Tblackglobe",
              meaning:
                "Temperature of a spherical model simulating an insect's body temperature, derived from ambient temperature and solar irradiance",
            },
          ],
        },
        {
          type: "paragraph",
          content:
            "Multiply relative pollinator abundance 1 by the activity index to obtain relative pollinator abundance 2. Calculate Euclidean distance from natural and semi-natural areas and apply the distance-decay function of Vallecillo et al. (2018) and Ricketts et al. (2008), using visitation rates as the coefficient.",
        },
        {
          type: "equation",
          label: "Distance-adjusted pollinator abundance",
          expression: "exp(ln(RPA₂) − 0.00104 × distance)",
          variables: [
            {
              symbol: "RPA₂",
              meaning: "Relative pollinator abundance 2",
            },
            {
              symbol: "distance",
              meaning: "Distance from natural and semi-natural areas",
            },
          ],
        },
        {
          type: "paragraph",
          content:
            "The calculated values are rescaled to a dimensionless index from 0 to 100 for display in WINEMAP.",
        },
      ],
      unit: "Dimensionless index (0–100)",
      keywords: ["Pollination", "floral resources", "activity rate"],
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3857",
      },
      contacts: [
        {
          organisation: "Eurac Research",
          address: "Viale Druso 1, 39100 Bolzano, Italy",
          email: "heidi.simion@eurac.edu",
        },
      ],
      references: [
        {
          citation:
            "European Environment Agency. (2021). Copernicus Land Monitoring Service: Riparian Zones status 2018",
          href: "https://land.copernicus.eu/local/riparian-zones/riparian-zones-2018",
        },
        {
          citation:
            "Fick, S.E. & Hijmans, R.J. (2017). WorldClim 2: new 1 km spatial resolution climate surfaces for global land areas. International Journal of Climatology, 37(12): 4302-4315",
        },
        {
          citation:
            "Marsoner, T., Simion, H., Giombini, V., Egarter Vigl, L., & Candiago, S. (2023). A Detailed Land Use/Land Cover Map for the European Alps Macro Region. Scientific Data 10 (1), 468.",
          href: "https://doi.org/10.1038/s41597-023-02344-3",
        },
        {
          citation:
            "Ricketts, T.H., Regetz, J., Steffan-Dewenter, I., Cunningham, S.A., Kremen, C., Bogdanski, A., Gemmill-Herren, B., Greenleaf, S.S., Klein, A.M., Mayfield, M.M., Morandin, L.A., Ochieng’, A. & Viana, B.F. (2008). Landscape effects on crop pollination services: are there general patterns?. Ecology Letters, 11(5), 499-515.",
          href: "https://doi.org/10.1111/j.1461-0248.2008.01157.x",
        },
        {
          citation:
            "Vallecillo, S., La Notte, A., Polce, C., Zulian, G., Alexandris, N., Ferrini, S., & Maes, J. (2018). Ecosystem services accounting: Part I - Outdoor recreation and crop pollination (EUR 29024 EN; JRC110321). Publications Office of the European Union.",
          href: "https://doi.org/10.2760/619793",
        },
        {
          citation:
            "Zulian, G., Maes, J., & Paracchini, M. L. (2013). Linking Land Cover Data and Crop Yields for Mapping and Assessment of Pollination Services in Europe. Land, 2(3), 472–492.",
          href: "https://doi.org/10.3390/land2030472",
        },
        {
          citation:
            "Zulian, G., Paracchini, M., Maes, J., & Liquete Garcia, M. (2013). ESTIMAP: Ecosystem services mapping at European scale (EUR 26474; JRC87585). Publications Office of the European Union.",
          href: "https://doi.org/10.2788/64713",
        },
      ],
    },
    map: createMapConfig({ assetId: "relative_pollination_potential" }),
  },
  {
    id: "erosion-control",
    name: "Soil Erosion Control",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle:
      "Relative capacity of ecosystems to prevent soil loss from water and wind erosion.",
    metadata: {
      created:
        "09-2021 under LUIGI Project (Linking Urban and Inner-Alpine Green Infrastructure-Multifunctional Ecosystem Services for more liveable territories)",
      description: [
        {
          type: "paragraph",
          content:
            "The indicator describes the prevention of soil erosion in the Alpine Space Cooperation Area.",
        },
      ],
      rationale: [
        {
          type: "paragraph",
          content:
            "Soil erosion is a widespread issue in natural and managed ecosystems, with several implications for environmental quality (soil deterioration) and social economy (decline in soil productivity). By protecting soil from wind and water processes, terrestrial ecosystems control soil erosion rates, therefore providing a fundamental ecosystem service that ensures human wellbeing.",
        },
      ],
      inputData: [
        {
          type: "paragraph",
          content:
            "The indicator is calculated using the Revised Universal Soil Loss Equation (RUSLE). The input data comprise:",
        },
        {
          type: "list",
          items: [
            "Land use and land cover information from Marsoner et al. (2023) maps for the European Alps macro region.",
            "Topographical characteristics derived from the Digital Elevation Model (DEM) provided by the European Environment Agency (2016).",
            "Climatic variables based on Marchi et al. (2020) and Fick & Hijmans (2017).",
            "Soil properties taken from Poggio et al. (2021).",
          ],
        },
      ],
      calculationProcess: [
        {
          type: "paragraph",
          content:
            "Soil erosion rates were estimated using the RUSLE, based on rainfall erosivity, soil erodibility, topography, and soil retention determined by vegetation cover (Panagos et al., 2015). Proxy values were used for the vegetation cover and soil conservation practice factors. Indicator values were subsequently rescaled to a 0–100 range, where higher values indicate greater soil erosion control.",
        },
        {
          type: "list",
          items: [
            "The rainfall erosivity factor (R) was calculated from monthly and annual precipitation data.",
            "The soil erodibility factor (K) was derived from soil texture, organic matter content, soil structure, and permeability characteristics.",
            "The topographic factor (LS) was computed from slope and flow accumulation rasters derived from the digital elevation model.",
            "Proxy values reported by Panagos et al. (2015) were assigned to the vegetation cover (C) and soil conservation practice (P) factors.",
          ],
        },
        {
          type: "paragraph",
          content:
            "Finally, soil retention (ΔA) was calculated as the difference between potential soil loss without vegetation cover and management practices and estimated actual soil loss under existing land cover conditions.",
        },
      ],
      unit: "Dimensionless index (0–100)",
      keywords: ["Soil erosion control", "soil quality"],
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3857",
      },
      contacts: [
        {
          organisation: "Eurac Research",
          address: "Viale Druso 1, 39100 Bolzano, Italy",
          email: "thomas.marsoner@eurac.edu",
        },
      ],
      references: [
        {
          citation:
            "European Environment Agency. (2016). EU-DEM v1.1. Copernicus Land Monitoring Service.",
          href: "https://sdi.eea.europa.eu/catalogue/srv/api/records/3473589f-0854-4601-919e-2e7dd172ff50",
        },
        {
          citation:
            "Fick, S. E., & Hijmans, R. J. (2017). WorldClim 2: New 1-km spatial resolution climate surfaces for global land areas. International Journal of Climatology, 37(12), 4302–4315.",
          href: "https://doi.org/10.1002/joc.5086",
        },
        {
          citation:
            "Marchi, M., Castellanos-Acuna, D., Hamann, A., Wang, T., Ray, D. & Menzel, A. (2020). ClimateEU, scale-free climate normals, historical time series, and future projections for Europe. Scientific Data 7, 428.",
          href: "https://doi.org/10.1038/s41597-020-00763-0",
        },
        {
          citation:
            "Marsoner, T., Simion, H., Giombini, V., Egarter Vigl, L., & Candiago, S. (2023). A Detailed Land Use/Land Cover Map for the European Alps Macro Region. Scientific Data 10 (1), 468.",
          href: "https://doi.org/10.1038/s41597-023-02344-3",
        },
        {
          citation:
            "Panagos, P., Borrelli, P., Meusburger, K., Alewell, C., Lugato, E., & Montanarella, L. (2015). Estimating the soil erosion cover-management factor at the European scale. Land Use Policy 48, 38–50.",
          href: "https://doi.org/10.1016/j.landusepol.2015.05.021",
        },
        {
          citation:
            "Poggio, L., de Sousa, L. M., Batjes, N. H., Heuvelink, G. B. M., Kempen, B., Ribeiro, E., & Rossiter, D. (2021). SoilGrids 2.0: producing soil information for the globe with quantified spatial uncertainty. SOIL, 7, 217–240.",
          href: "https://doi.org/10.5194/soil-7-217-2021",
        },
      ],
    },
    map: createMapConfig({ assetId: "soil_erosion_prevention" }),
  },
  {
    id: "pest-control",
    name: "Pest control",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle:
      "Relative potential to sustain natural pest control in agricultural areas.",
    metadata: {
      created: "18-06-2026",
      description: [
        {
          type: "paragraph",
          content:
            "The natural pest control index describes the potential of agricultural landscapes to support natural pest control through the surrounding semi-natural habitats. The index considers landscape elements within a 500 m flight radius based on Catarino et al. (2025). Higher values indicate greater potential for natural pest control as it supports natural enemy populations.",
        },
      ],
      rationale: [
        {
          type: "paragraph",
          content:
            "Natural pest control is a regulating service supported by biodiversity. The semi-natural habitats surrounding vineyards landscapes such as hedgerows and grasslands can provide food and shelter for natural enemies of pests. The natural pest control also supports vineyard management techniques as it implies less use of pesticides.",
        },
      ],
      inputData: [
        {
          type: "paragraph",
          content:
            "The following high-resolution layers from the European Environment Agency (2025) are used:",
        },
        {
          type: "list",
          items: [
            "High Resolution Layer Tree Cover Density,",
            "High Resolution Layer Woody Vegetation Mask,",
            "High Resolution Layer Grassland,",
            "CORINE Land Cover",
          ],
        },
        {
          type: "paragraph",
          content:
            "In addition, the Nitrogen layer from the CAPRI model is used to define the extensive grasslands (Koeble et al., 2026).",
        },
      ],
      calculationProcess: [
        {
          type: "paragraph",
          content:
            "The index resamples the dataset published by Catarino et al. (2025).",
        },
        {
          type: "list",
          ordered: true,
          items: [
            "Merge tree-cover density and woody-vegetation-mask datasets. Apply morphological spatial pattern analysis to distinguish linear and areal features, and edge and interior positions.",
            "Incorporate extensive grasslands identified using nitrogen inputs from the CAPRI nitrogen layer.",
            "Estimate the contribution of semi-natural areas to natural pest control from average natural-enemy abundances within a 500 m radius.",
            "Use CORINE Land Cover to restrict the result to agricultural areas.",
          ],
        },
        {
          type: "paragraph",
          content:
            "The calculated values are rescaled to a dimensionless index from 0 to 100 for display in WINEMAP.",
        },
      ],
      unit: "Dimensionless index (0–100)",
      keywords: [
        "Agriculture",
        "Pest Control",
        "landscape complexity",
        "habitat composition",
      ],
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3035",
      },
      contacts: [
        {
          organisation: "Universität Bayreuth",
          address: "Universitätsstraße 30, 95447 Bayreuth, Germany",
          email: "ecological.services@uni-bayreuth.de",
          phone: "+49 (0)921 / 55-2252",
        },
      ],
      references: [
        {
          citation:
            "Catarino, R., Klinnert, A., Barbosa, A. L., et al. (2025). Mapping the potential of natural pest control services in Pan - European landscapes at 50 m resolution. Scientific Data, 12, 1865.",
          href: "https://doi.org/10.1038/s41597-025-06138-7",
        },
        {
          citation:
            "European Environment Agency. (2025). Copernicus Land Monitoring Service: Pan-European land monitoring products. European Union’s Copernicus Land Monitoring Service.",
          href: "https://land.copernicus.eu/en/products?tab=full_coverage_land_cover__use",
        },
        {
          citation:
            "Koeble, R., Leip, A., Kempen, M., et al. (2026). EU wide disaggregated CAPRI model data: Crops, livestock, nitrogen in-and outputs (timeseries 2000–2018). Scientific Data, 13, 1085.",
          href: "https://doi.org/10.1038/s41597-026-06919-8",
        },
      ],
    },
    map: createMapConfig({ assetId: "pest_control_index_masked" }),
  },
  {
    id: "net-primary-production",
    name: "Net primary production",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle: "Thermal growing conditions and ripening suitability",
    metadata: {
      description: [
        {
          type: "paragraph",
          content:
            "The Net Primary Production (NPP) indicator represents the amount of carbon fixed by vegetation through photosynthesis and available for plant growth. It is a fundamental measure of ecosystem productivity and reflects the capacity of ecosystems to generate biomass.",
        },
        {
          type: "paragraph",
          content:
            "Higher NPP values indicate more productive ecosystems with favorable growing conditions, contributing to carbon sequestration, biomass availability, and overall ecosystem functioning. The indicator is expressed on a standardized 0–100 scale, where higher values correspond to greater ecosystem productivity.",
        },
      ],
      rationale: [],
      inputData: [],
      calculationProcess: [
        {
          type: "paragraph",
          content:
            "Annual Net Primary Production (g C/mÂ²/year) was derived from Gross Primary Production using a Carbon Use Efficiency factor of 0.5. The original EEA dataset (2018–2022) was averaged across the five-year period for the study area. The resulting values were standardized to a 0–100 index scale.",
        },
      ],
      unit: "Dimensionless index (0–100)",
      keywords: [],
      created:
        "11-2024 under AGATA Project (Accessible ecoloGicAl daTA for resilient Viticulture)",
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3857",
      },
      contacts: [
        {
          organisation: "Eurac Research",
          address: "Viale Druso 1, 39100 Bolzano, Italy",
          email: "heidi.simion@eurac.edu",
        },
      ],
      references: [
        {
          citation:
            "European Environment Agency, 2023. Medium Resolution Net Primary Production [Dataset]- NPP, raster 196m version 1, Nov. 2023. European Environment Agency. Available at: https://sdi.eea.europa.eu/catalogue/srv/api/records/28d6b823-e2fd-4bf4-a6aa-cb6a359c52da?language=all (Accessed: 01/2025)(eea_r_3035_196_m_modis-npp_p_2000-2022_v01_r00)",
          href: "https://sdi.eea.europa.eu/catalogue/srv/api/records/28d6b823-e2fd-4bf4-a6aa-cb6a359c52da?language=all",
        },
      ],
    },
    map: createMapConfig({ assetId: "netprimaryproduction" }),
  },
  {
    id: "outdoor-recreation",
    name: "Outdoor recreation",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle:
      "Relative potential of landscapes to provide accessible nature-based recreation opportunities.",
    metadata: {
      description: [
        {
          type: "paragraph",
          content:
            "The Outdoor Recreation indicator represents the relative capacity of ecosystems to provide nature-based recreational opportunities. Access to natural and semi-natural environments contributes substantially to physical health, mental well-being, and overall quality of life.",
        },
        {
          type: "paragraph",
          content:
            "Recreational attractiveness depends on multiple landscape characteristics, including naturalness, scenic diversity, terrain features, water presence, and accessibility. Areas combining ecological value with good accessibility typically offer higher recreational potential. The indicator is expressed on a 0–100 scale, where higher values indicate greater potential to support outdoor recreational activities.",
        },
      ],
      rationale: [],
      inputData: [],
      calculationProcess: [
        {
          type: "paragraph",
          content:
            "The model integrates six spatial components: degree of naturalness, presence of protected areas (e.g., Natura 2000), presence of water bodies, landscape diversity, terrain ruggedness, and density of mountain peaks. Accessibility weighting was applied to account for proximity to infrastructure and settlements. The composite indicator was standardized to a 0–100 scale.",
        },
      ],
      unit: "Dimensionless index (0–100)",
      keywords: [],
      created:
        "11-2024 under AGATA Project (Accessible ecoloGicAl daTA for resilient Viticulture)",
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3857",
      },
      contacts: [
        {
          organisation: "Eurac Research",
          address: "Viale Druso 1, 39100 Bolzano, Italy",
          email: "heidi.simion@eurac.edu",
        },
      ],
      references: [
        {
          citation:
            'Schirpke, Uta, et al. "Revealing spatial and temporal patterns of outdoor recreation in the European Alps and their surroundings." Ecosystem services 31 (2018): 336-350.',
        },
        {
          citation:
            "EU, Copernicus Land Monitoring Service. (2019). European Environment Agency (EEA)-dataset: CORINE land cover-2018, version 2020_20u1. https://land.copernicus.eu/pan-european/corine-land-cover",
          href: "https://land.copernicus.eu/pan-european/corine-land-cover",
        },
        {
          citation:
            "European Environment Agency (EEA)-dataset: Natura 2000 (vector) - version 2017, Mar. 2018. European Environment Agency. Available at https://www.eea.europa.eu/en/datahub/datahubitem-view/6fc8ad2d-195d-40f4-bdec-576e7d1268e4?activeAccordion=1091667.(eea_v_3035_100_k_natura2000_p_2022_v01_r00)",
          href: "https://www.eea.europa.eu/en/datahub/datahubitem-view/6fc8ad2d-195d-40f4-bdec-576e7d1268e4?activeAccordion=1091667.(eea_v_3035_100_k_natura2000_p_2022_v01_r00",
        },
        {
          citation:
            "European Environment Agency, 2016. EU-DEM v1.1. Copernicus Land Monitoring Service. https://sdi.eea.europa.eu/catalogue/srv/api/records/3473589f-0854-4601-919e-2e7dd172ff50",
          href: "https://sdi.eea.europa.eu/catalogue/srv/api/records/3473589f-0854-4601-919e-2e7dd172ff50",
        },
        {
          citation:
            "OpenStreetMap contributors. Country shapefiles [Data files from 01.2020]. Retrieved from https://download.geofabrik.de (2020)",
          href: "https://download.geofabrik.de",
        },
      ],
    },
    map: createMapConfig({ assetId: "outdoor_recreation_index" }),
  },
  {
    id: "landscape-aesthetics",
    name: "Landscape aesthetics",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle:
      "Relative scenic value of landscapes based on visibility and landscape composition.",
    metadata: {
      description: [
        {
          type: "paragraph",
          content:
            "The Landscape Aesthetics indicator represents the relative scenic value of landscapes. Scenic beauty influences human well-being, recreational behavior, and regional attractiveness, and is therefore an important cultural ecosystem service.",
        },
        {
          type: "paragraph",
          content:
            "Landscape aesthetics depend on both intrinsic landscape characteristics and visibility. Diverse, natural, and visually structured environments are generally perceived as more attractive. The indicator is expressed on a 0–100 scale, where higher values indicate landscapes with higher relative scenic quality.",
        },
      ],
      rationale: [],
      inputData: [],
      calculationProcess: [
        {
          type: "paragraph",
          content:
            "The indicator combines a visibility analysis and an assessment of landscape beauty. Visibility was calculated using observer points distributed across raster cells and built-up areas, including population-weighted locations. Landscape beauty was estimated using proxy values assigned to land cover types and applying focal statistics within a 500 m radius to account for the perception of surrounding landscapes. User-generated Flickr photo data were additionally considered as a proxy for perceived attractiveness. Results were standardized to a 0–100 scale.",
        },
      ],
      unit: "Dimensionless index (0–100)",
      keywords: [],
      created:
        "11-2024 under AGATA Project (Accessible ecoloGicAl daTA for resilient Viticulture)",
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3857",
      },
      contacts: [
        {
          organisation: "Eurac Research",
          address: "Viale Druso 1, 39100 Bolzano, Italy",
          email: "heidi.simion@eurac.edu",
        },
      ],
      references: [
        {
          citation:
            "GarcÃ­a, A. M., SantÃ©, I., Loureiro, X. & Miranda, D. Green infrastructure spatial planning considering ecosystem services assessment and trade-off analysis. Application at landscape scale in Galicia region (NW Spain). Ecosystem Services 43, 101115 (2020).",
        },
        {
          citation:
            "Schirpke, U. Effects of past landscape changes on aesthetic landscape values in the European Alps. Landscape and Urban Planning 13 (2021).",
        },
        {
          citation:
            "Marsoner, T., Simion, H., Giombini, V. et al. A detailed land use/land cover map for the European Alps macro region. Sci Data 10, 468 (2023). https://doi.org/10.1038/s41597-023-02344-3",
          href: "https://doi.org/10.1038/s41597-023-02344-3",
        },
        {
          citation:
            "European Environment Agency, 2016. EU-DEM v1.1. Copernicus Land Monitoring Service. https://sdi.eea.europa.eu/catalogue/srv/api/records/3473589f-0854-4601-919e-2e7dd172ff50",
          href: "https://sdi.eea.europa.eu/catalogue/srv/api/records/3473589f-0854-4601-919e-2e7dd172ff50",
        },
        {
          citation:
            "Schirpke, U., Meisch, C., Marsoner, T. & Tappeiner, U. Revealing spatial and temporal patterns of outdoor recreation in the European Alps and their surroundings. Ecosystem Services 31, 336â€“350 (2018).",
        },
      ],
    },
    map: createMapConfig({ assetId: "landscape_aesthetics_index" }),
  },
  {
    id: "habitat-provision",
    name: "Habitat Provision",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle: "",
    metadata: {
      created: "29-06-2026",
      description: [
        {
          type: "paragraph",
          content:
            "The Habitat Provision index represents the potential capacity of vineyard landscapes to provide habitat-supporting conditions for wild life. It is based on the presence of habitat supporting elements in vineyard landscapes units, including forests, grasslands, riparian zones, small woody features and protected areas. The indicator identifies vineyard landscapes where habitat provision is likely to be stronger, as well as areas where restoration or landscape planning measures could enhance biodiversity-supporting functions.",
        },
      ],
      rationale: [
        {
          type: "paragraph",
          content:
            "Habitat provision is a key ecological function underpinning several ecosystem services. In vineyard landscapes, natural habitats can provide shelter, feeding resources, breeding sites and movement structures for wild species, including pollinators, natural enemies and other organisms contributing to agroecosystem functioning. The capacity of a landscape to provide habitats depends not only on the presence of these elements, but also on their abundance and spatial configuration around vineyard areas. Simplified or fragmented landscapes may reduce habitat availability and continuity, limiting the ecological functions that support biodiversity, pollination, biological control, water regulation and resilience.",
        },
      ],
      inputData: [
        {
          type: "paragraph",
          content:
            "The indicator is calculated using datasets from Copernicus and the LUISA land-use/land-cover map (European Commission. Joint Research Centre, 2021; European Environment Agency, 2025). The selected classes include:",
        },
        {
          type: "list",
          items: [
            "forests, grasslands, small woody features from the Copernicus – Full-coverage Land Cover and Land Use.",
            "Natura 2000 and Riparian areas land-use/land-cover map from the Copernicus - Land Cover & Use in Priority Areas.",
            "Viticultural areas are created by merging data from different sources: a specific land-use/land-cover map developed for the Alpine Space Cooperation Area (Marsoner et al., 2023), Copernicus High Resolution Layer Croplands (European Environment Agency, 2025), and an improved version of Corine Land Cover (European Commission. Joint Research Centre, 2021).",
          ],
        },
      ],
      calculationProcess: [
        {
          type: "list",
          ordered: true,
          items: [
            "Harmonise selected land-use/land-cover classes from LUISA, Copernicus full-coverage products, Natura 2000 and riparian-area datasets.",
            "Create a binary raster: assign 1 to natural, semi-natural or protected landscape elements relevant for habitat provision, and 0 to other cells.",
            "For each 10 m cell, sum habitat-supporting elements within a circular neighbourhood with a radius of 4,928 m.",
            "Summarise the result using vineyard areas at 100 m resolution.",
          ],
        },
        {
          type: "paragraph",
          content:
            "The neighbourhood radius represents the typical landscape context of Alpine vineyards. It is the median across 2000–2018 of the 75th-percentile distance to the fifth-nearest vineyard-patch centroid.",
        },
        {
          type: "paragraph",
          content:
            "Higher values indicate greater potential to support wild species and biodiversity-related ecosystem services. Lower values indicate more simplified or fragmented landscapes with weaker habitat provision potential.",
        },
        {
          type: "paragraph",
          content:
            "The calculated values are rescaled to a dimensionless index from 0 to 100 for display in WINEMAP.",
        },
      ],
      unit: "Dimensionless index (0–100)",
      keywords: [
        "Ecosystem services",
        "Ecological connectivity",
        "Ecological flows",
        "Green infrastructure",
        "Viticultural landscapes",
      ],
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3035",
      },
      contacts: [
        {
          organisation: "Universität Bayreuth",
          address: "Universitätsstraße 30, 95447 Bayreuth, Germany",
          email: "ecological.services@uni-bayreuth.de",
          phone: "+49 (0)921 / 55-2252",
        },
      ],
      references: [
        {
          citation:
            "European Commission. Joint Research Centre. (2021). The LUISA Base Map 2018: A Geospatial Data Fusion Approach to Increase the Detail of European Land Use/Land Cover Data. Publications Office.",
          href: "https://doi.org/10.2760/503006",
        },
        {
          citation:
            "European Environment Agency. (2025). Copernicus Land Monitoring Service: Pan-European Land Monitoring Products. European Union’s Copernicus Land Monitoring Service.",
          href: "https://land.copernicus.eu/en/products?tab=full_coverage_land_cover__use",
        },
        {
          citation:
            "Marsoner, T., Simion, H., Giombini, V., Egarter Vigl, L., & Candiago, S. (2023). A Detailed Land Use/Land Cover Map for the European Alps Macro Region. Scientific Data 10 (1), 468.",
          href: "https://doi.org/10.1038/s41597-023-02344-3",
        },
      ],
    },
    map: createMapConfig({ assetId: "habitat_provision" }),
  },
  {
    id: "local-water-recharge",
    name: "Local Water Recharge",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle: "",
    metadata: {
      created: "16-07-2026",
      description: [
        {
          type: "paragraph",
          content:
            "The local water recharge index reflects the amount of rainfall that contributes to infiltration and groundwater recharge after accounting for water that is lost through runoff, evaporation, and used by vegetation.",
        },
      ],
      rationale: [
        {
          type: "paragraph",
          content:
            "Water is essential for viticulture. Both insufficient and excessive water can affect vineyard landscapes by altering soil conditions and influencing grapevine development. Maintaining a balanced water supply is therefore important for the vineyards. Local water recharge also provides insights of how the vineyard landscapes contributes to the regulation of water.",
        },
      ],
      inputData: [
        {
          type: "paragraph",
          content:
            "Local water recharge is obtained through the InVEST Seasonal Water Yield model (Natural Capital Project, 2025). The following data is needed:",
        },
        {
          type: "list",
          items: [
            "Land use/land cover: CORINE Land Cover 2018 from the Copernicus Land Monitoring Service (2020), the LUISA Base Map 2018 from Pigaiani & Batista e Silva (2021), and the land use/land cover map for the European Alps macro-region from Marsoner et al. (2023) are combined and processed to produce a final land use/land cover map from 2018 and used in the model.",
            "Digital Elevation Model: The EU-DEM dataset from Eurostat (2016) is used to represent the terrain.",
            "Watersheds: Watersheds from Lehner & Grill (2013) were used as area of interest (AOI).",
            "Climate data: Monthly precipitation and monthly potential evapotranspiration data for 2018 are obtained from TerraClimate (Abatzoglou et al., 2018).",
            "Soil data: Soil hydrologic group information is obtained from Future Water (2026).",
            "Rain events: Daily precipitation for 2018 are taken from the CHELSA-daily dataset (Karger, 2025).",
            "Biophysical parameters: The crop coefficient (Kc) and curve number values, are taken using information from Allen et al. (1998) and Jaafar et al. (2019).",
          ],
        },
      ],
      calculationProcess: [
        {
          type: "paragraph",
          content:
            "The InVEST Seasonal Water Yield model calculates local water recharge using an annual water balance: precipitation remaining after quickflow (runoff) and actual evapotranspiration.",
        },
        {
          type: "equation",
          label: "Annual local water recharge",
          expression: "Lᵢ = Pᵢ − QFᵢ − AETᵢ",
          variables: [
            {
              symbol: "Pᵢ",
              meaning: "Annual precipitation",
            },
            {
              symbol: "QFᵢ",
              meaning: "Annual quickflow",
            },
            {
              symbol: "AETᵢ",
              meaning: "Annual actual evapotranspiration",
            },
          ],
        },
        {
          type: "paragraph",
          content:
            "Actual evapotranspiration is calculated based on potential evapotranspiration. Monthly potential evapotranspiration is calculated from reference evapotranspiration and the crop coefficient.",
        },
        {
          type: "equation",
          label: "Monthly potential evapotranspiration",
          expression: "PET = Kc × ET₀",
          variables: [
            {
              symbol: "Kc",
              meaning: "Crop coefficient",
            },
            {
              symbol: "ET₀",
              meaning: "Reference evapotranspiration",
            },
          ],
        },
        {
          type: "paragraph",
          content:
            "Monthly actual evapotranspiration values are summed to obtain the annual value used in the recharge calculation.",
        },
        {
          type: "paragraph",
          content:
            "The calculated values are rescaled to a dimensionless index from 0 to 100 for display in WINEMAP.",
        },
      ],
      unit: "Dimensionless index (0–100)",
      keywords: [
        "Water regulation",
        "local water recharge",
        "Viticulture",
        "InVEST",
        "SWY",
      ],
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3035",
      },
      contacts: [
        {
          organisation: "Universität Bayreuth",
          address: "Universitätsstraße 30, 95447 Bayreuth, Germany",
          email: "ecological.services@uni-bayreuth.de",
          phone: "+49 (0)921 / 55-2252",
        },
      ],
      references: [
        {
          citation:
            "Abatzoglou, J. T., Dobrowski, S. Z., Parks, S. A., & Hegewisch, K. C. (2018). TerraClimate, a high-resolution global dataset of monthly climate and climatic water balance from 1958–2015",
          href: "https://doi.org/10.1038/sdata.2017.191",
        },
        {
          citation:
            "Allen, R. G., Pereira, L. S., Raes, D., & Smith, M. (1998). Crop evapotranspiration: Guidelines for computing crop water requirements (FAO Irrigation and Drainage Paper 56). Food and Agriculture Organization of the United Nations.",
        },
        {
          citation:
            "Copernicus Land Monitoring Service. (2020). CORINE Land Cover 2018 (vector/raster 100 m), Europe, 6 -yearly.",
          href: "https://land.copernicus.eu/en/products/corine-land-cover/clc2018",
        },
        {
          citation: "Eurostat. (2016). EU-DEM (Slope). European Commission.",
          href: "https://ec.europa.eu/eurostat/web/gisco/geodata/digital-elevation-model/eu-dem#Slope",
        },
        {
          citation:
            "FutureWater. FutureWater: Research and consultancy for a sustainable future of our water resources. Retrieved online 02, 2026, from",
          href: "https://www.futurewater.eu/",
        },
        {
          citation:
            "Jaafar, H. H., Farah A. A., & Naji El B. (2019). GCN250, New Global Gridded Curve Numbers for Hydrologic Modeling and Design. Scientific Data 6 (1), 145.",
          href: "https://doi.org/10.1038/s41597-019-0155-x",
        },
        {
          citation:
            "Karger, D. N. (2025). CHELSA-daily climate data at high resolution. EnviDat.",
          href: "https://doi.org/10.16904/envidat.687",
        },
        {
          citation:
            "Lehner, B., & Grill, G. (2013). Global river hydrography and network routing: Baseline data and new approaches to study the world’s large river systems. Hydrological Processes, 27 (15), 2171–2186.",
          href: "https://doi.org/10.1002/hyp.9740",
        },
        {
          citation:
            "Marsoner, T., Simion, H., Giombini, V., Egarter Vigl, L. & Candiago, S. (2023). A Detailed Land Use/Land Cover Map for the European Alps Macro Region. Scientific Data 10 (1), 468.",
          href: "https://doi.org/10.1038/s41597-023-02344-3",
        },
        {
          citation:
            "Natural Capital Project. (2025). InVEST. Seasonal Water Yield model: User guide. Stanford University.",
          href: "https://storage.googleapis.com/releases.naturalcapitalproject.org/invest-userguide/latest/en/seasonal_water_yield.html",
        },
        {
          citation:
            "Pigaiani, C., & Batista e Silva, F. 2021. The LUISA Base Map 2018 (EUR 30663 EN). Publications Office of the European Union.",
          href: "https://doi.org/10.2760/503006",
        },
      ],
    },
    map: createMapConfig({ assetId: "local_recharge" }),
  },
  {
    id: "persistence-vineyards",
    name: "Persistence of Vineyard Landscapes",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle: "",
    metadata: {
      created: "01-04-2026",
      description: [
        {
          type: "paragraph",
          content:
            "The persistence of vineyard landscape index quantifies the historical continuity, and therefore the potential heritage value, of viticultural landscapes based on the persistence of vineyards over time. It analyses vineyard landscapes across the Alpine Space cooperation area from 2000 to 2018.",
        },
      ],
      rationale: [
        {
          type: "paragraph",
          content:
            "Vineyard landscapes are cultural landscapes with features encompassing traditional agricultural practices and peculiar landscape structures. By analysing the historical persistence of vineyard areas, it is possible to get a proxy of its capacity to supply heritage values in the face of drivers such as landscape intensification. The index assigns higher values to vineyard areas with long historical persistence and a reduced current surface compared with the past. Conversely, where vineyard surface has increased over time, the index returns lower values.",
        },
      ],
      inputData: [
        {
          type: "paragraph",
          content:
            "Layers from Corine Land Cover layers for 2000, 2006, 2012 and 2018 are used to identify the presence and surface extent of vineyards within each 100 m cell (European Environment Agency, 2025). Vineyard areas are extracted for each reference year and used to calculate both temporal persistence and the change in vineyard surface between 2000 and 2018.",
        },
      ],
      calculationProcess: [
        {
          type: "paragraph",
          content:
            "The calculation is adapted from Piras et al. (2025). Vineyard landscapes are defined using a circular neighbourhood with a radius of 4,928 m. This is the median across years of the 75th-percentile distance to the fifth-nearest vineyard-patch centroid.",
        },
        {
          type: "paragraph",
          content:
            "The same radius is used for all years to keep the landscape definition consistent over 2000–2018. For each 100 m cell, historical presence is multiplied by the ratio of vineyard surface in 2000 to vineyard surface in 2018.",
        },
        {
          type: "equation",
          label: "Persistence of vineyard landscapes",
          expression: "Pvl = Hpv × (Hgd / Pgd)",
          variables: [
            {
              symbol: "Hpv",
              meaning:
                "Number of reference years with vineyards divided by the total number of reference years considered",
            },
            {
              symbol: "Hgd",
              meaning: "Vineyard surface in 2000",
            },
            {
              symbol: "Pgd",
              meaning: "Vineyard surface in 2018",
            },
          ],
        },
        {
          type: "paragraph",
          content:
            "Higher values indicate long historical persistence combined with a decrease in vineyard extent compared with the past.",
        },
        {
          type: "paragraph",
          content:
            "The calculated values are rescaled to a dimensionless index from 0 to 100 for display in WINEMAP.",
        },
      ],
      unit: "Dimensionless index (0–100)",
      keywords: [
        "Viticulture",
        "Landscape continuity",
        "Temporal analysis",
        "Heritage",
      ],
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3035",
      },
      contacts: [
        {
          organisation: "Universität Bayreuth",
          address: "Universitätsstraße 30, 95447 Bayreuth, Germany",
          email: "ecological.services@uni-bayreuth.de",
          phone: "+49 (0)921 / 55-2252",
        },
      ],
      references: [
        {
          citation:
            "European Environment Agency. (2025). Corine Land Cover. Version Corine land cover 2018 version 2020.",
          href: "https://land.copernicus.eu/pan-european/corine-land-cover/clc2018",
        },
        {
          citation:
            "Piras, F., Santoro, A., Romano, F., & Agnoletti, M. (2025). The VASA (Historical and Environmental Evaluation) Multitemporal Approach for the Analysis and Assessment of Rural Landscape Transformations. Landscape Ecology 40 (3): 56.",
          href: "https://doi.org/10.1007/s10980-025-02072-6",
        },
      ],
    },
    map: createMapConfig({ assetId: "persistence_vineyard_landscape" }),
  },
  {
    id: "soil-water",
    name: "Plant available Soil Water",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle: "Water available for plant uptake in the upper metre of soil.",
    metadata: {
      created: "16 July 2026",
      description: [
        {
          type: "paragraph",
          content:
            "Plant available soil water represents the amount of water available in soil for plant uptake. Higher values indicate a greater capacity to buffer dry periods. Lower values indicate less water available for plant uptake and may require additional water-management strategies.",
        },
      ],
      rationale: [
        {
          type: "paragraph",
          content:
            "Prolonged dry periods can affect berry growth, sugar content and acidity, potentially reducing grape yield and quality. This indicator represents soil water availability within the upper 100 cm of soil across the Alpine Space Cooperation Area.",
        },
        {
          type: "paragraph",
          content:
            "It identifies potential water supplies for grapevine uptake and areas more susceptible to water stress. Grapevine rooting depth varies with variety, soil conditions and vineyard management.",
        },
      ],
      inputData: [
        {
          type: "paragraph",
          content:
            "Volumetric water datasets for field capacity and permanent wilting point are provided for different soil depth intervals (Turek et al., 2023).",
        },
        {
          type: "list",
          items: [
            [
              {
                text: "Field capacity: ",
                weight: "semibold",
              },
              {
                text: "water retained in soil after excess water has drained away.",
              },
            ],
            [
              {
                text: "Permanent wilting point: ",
                weight: "semibold",
              },
              {
                text: "soil water content at which plants can no longer extract sufficient water.",
              },
            ],
          ],
        },
        {
          type: "table",
          caption: "Soil layers included in the calculation",
          columns: ["Depth interval", "Layer thickness"],
          rows: [
            ["0–5 cm", "5 cm"],
            ["5–15 cm", "10 cm"],
            ["15–30 cm", "15 cm"],
            ["30–60 cm", "30 cm"],
            ["60–100 cm", "40 cm"],
          ],
        },
      ],
      calculationProcess: [
        {
          type: "paragraph",
          content:
            "The calculation is adapted from Gupta et al. (2023). For each soil layer, subtract the volumetric water content at permanent wilting point from that at field capacity, and multiply by the layer thickness.",
        },
        {
          type: "equation",
          expression: "PASWᵢ = z × (qFC − qWP)",
          label: "Plant available soil water in layer i",
          variables: [
            {
              symbol: "z",
              meaning: "Soil layer thickness",
            },
            {
              symbol: "qFC",
              meaning: "Volumetric water content at field capacity",
            },
            {
              symbol: "qWP",
              meaning: "Volumetric water content at permanent wilting point",
            },
          ],
        },
        {
          type: "equation",
          expression: "z = zbottom − zupper",
          label: "Soil layer thickness",
          variables: [
            {
              symbol: "zbottom",
              meaning: "Lower depth boundary of the layer",
            },
            {
              symbol: "zupper",
              meaning: "Upper depth boundary of the layer",
            },
          ],
        },
        {
          type: "paragraph",
          content:
            "Calculate this difference separately for each depth interval, weight it by the corresponding layer thickness, and sum the results across all five layers. The calculated values are rescaled to a dimensionless index from 0 to 100 for display in WINEMAP.",
        },
      ],
      unit: "Dimensionless index (0–100)",
      keywords: [
        "Water availability",
        "Plant uptake",
        "Viticulture",
        "Adaptation",
        "Drought",
      ],
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3035",
      },
      contacts: [
        {
          organisation: "Universität Bayreuth",
          address: "Universitätsstraße 30, 95447 Bayreuth, Germany",
          email: "ecological.services@uni-bayreuth.de",
          phone: "+49 (0)921 / 55-2252",
        },
      ],
      references: [
        {
          citation:
            "Gupta, S., Lehmann, P., Bickel, S., Bonetti, S., & Or, D. (2023). Global mapping of potential and climatic plant-available soil water. Journal of Advances in Modeling Earth Systems, 15, e2022MS003277.",
          href: "https://doi.org/10.1029/2022MS003277",
        },
        {
          citation:
            "Turek, M. E., Poggio, L., Batjes, N. H., et al. (2023). Global mapping of volumetric water retention at 100, 330 and 15,000 cm suction using the WoSIS database. International Soil and Water Conservation Research, 11(2), 225–239.",
          href: "https://doi.org/10.1016/j.iswcr.2022.08.001",
        },
      ],
    },
    map: createMapConfig({ assetId: "plant_available_soil_water" }),
  },
  {
    id: "wine-production-potential",
    name: "Potential of Wine Production",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle: "",
    metadata: {
      created: "21-08-2026",
      description: [
        {
          type: "paragraph",
          content:
            "The potential of wine production index assesses the potential spatial distribution of vineyards with higher and lower productivity. It is calculated considering the wine production for the year 2018, downscaling it using information about agri-environmental zones and phenological indicators to the vineyard level, so to provide information of more and less productive areas in the Alpine Space cooperation area.",
        },
      ],
      rationale: [
        {
          type: "paragraph",
          content:
            "Wine production is the most important ecosystem service provided by vineyard landscapes, which own existence is tied to the production of grapes and the related products. Allocation of wine production is particularly difficult because production data are usually not available at fine grain scale and production depends on multiple local factors. The index is disaggregating statistics on wine yield at regional level using remote sensed data and needs to be considered as an indications of areas with higher and lower yields, with all the related limitations.",
        },
      ],
      inputData: [
        {
          type: "list",
          items: [
            "Wine production values (hl) for 2018 are taken from different national and regional statistical offices. The production data is typically provided in either wine or grape yield and converted accordingly, using a factor of 0.7, for which 1 kg grapes correspond to 0.7 l wine (Food and Agriculture Organization of the United Nations, 2009).",
            "Viticultural areas are created by merging data from different sources: a specific land-use/land-cover map developed for the Alpine Space Cooperation Area (Marsoner et al., 2023), Copernicus High Resolution Layer Croplands (European Environment Agency, 2025), and an improved version of Corine Land Cover (European Commission. Joint Research Centre, 2021).",
            "Data about the characterization of agricultural systems into agri-environmental zones is taken from (Beckmann et al., 2022).",
            "Two datasets describing vegetation growth are used: the Total Productivity, which is the growing season integral computed using plant phenology measurements values between the start and end of each season (European Environment Agency, 2021b), and the Season Maximum Date which is the date of the maximum measured plant phenology (European Environment Agency, 2021a).",
          ],
        },
      ],
      calculationProcess: [
        {
          type: "paragraph",
          content:
            "Wine production for 2018 is downscaled from administrative units to vineyard pixels.",
        },
        {
          type: "list",
          ordered: true,
          items: [
            "Filter total productivity data to pixels whose peak productivity falls within the peak grape-growing period, 1 May–31 July.",
            "Intersect the administrative units reporting wine or grape production with agri-environmental classes to create unique production zones.",
            "Use total productivity during the grape-growing period, agri-environmental classes and the number of vineyards to weight more and less productive zones and allocate wine yield among them.",
            "Allocate each zone's production to 10 m vineyard pixels using total productivity for the zone and for each vineyard pixel.",
            "Summarise mean vineyard yield within a circular neighbourhood with a radius of 4,928 m, using vineyard areas at 100 m resolution.",
          ],
        },
        {
          type: "paragraph",
          content:
            "The neighbourhood radius represents the typical landscape context of Alpine vineyards: the median across years of the 75th-percentile distance to the fifth-nearest vineyard-patch centroid.",
        },
        {
          type: "paragraph",
          content:
            "The calculated values are rescaled to a dimensionless index from 0 to 100 for display in WINEMAP.",
        },
      ],
      unit: "Dimensionless index (0–100)",
      keywords: ["Viticulture", "wine production", "grape production"],
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3035",
      },
      contacts: [
        {
          organisation: "Universität Bayreuth",
          address: "Universitätsstraße 30, 95447 Bayreuth, Germany",
          email: "ecological.services@uni-bayreuth.de",
          phone: "+49 (0)921 / 55-2252",
        },
      ],
      references: [
        {
          citation:
            "Beckmann, M., Didenko, G., Bullock, J. M. et al. (2022). Archetypes of Agri-Environmental Potential: A Multi-Scale Typology for Spatial Stratification and Upscaling in Europe. Environmental Research Letters 17 (11): 115008.",
          href: "https://doi.org/10.1088/1748-9326/ac9cf5",
        },
        {
          citation:
            "European Commission. Joint Research Centre. (2021). The LUISA Base Map 2018: A Geospatial Data Fusion Approach to Increase the Detail of European Land Use/Land Cover Data. Publications Office.",
          href: "https://doi.org/10.2760/503006",
        },
        {
          citation:
            "European Environment Agency. (2021a). Season Maximum Date 2017-Present (Raster 10 m), Europe, Yearly, Sept. 2021. (Version 01.01). GeoTIFF. European Environment Agency.",
          href: "https://doi.org/10.2909/E2F5FAE4-7EFC-440B-B04F-4F6EE1C48E69",
        },
        {
          citation:
            "European Environment Agency. (2021b). Total Productivity 2017-Present (Raster 10 m), Europe, Yearly, Sept. 2021. (Version 01.01). GeoTIFF. European Environment Agency.",
          href: "https://doi.org/10.2909/977E4BB8-407F-48EC-B4C4-403BCA5A6A3B",
        },
        {
          citation:
            "European Environment Agency. (2025). Copernicus Land Monitoring Service: Pan-European Land Monitoring Products. European Union’s Copernicus Land Monitoring Service.",
          href: "https://land.copernicus.eu/en/products?tab=full_coverage_land_cover__use",
        },
        {
          citation:
            "Food and Agriculture Organization of the United Nations. (2009). Grapes/Wine Agribusiness Handbook.",
          href: "https://www.fao.org/4/al176e/al176e.pdf",
        },
        {
          citation:
            "Marsoner, T., Simion, H., Giombini, V., Egarter Vigl, L., & Candiago, S. (2023). A Detailed Land Use/Land Cover Map for the European Alps Macro Region. Scientific Data 10 (1), 468.",
          href: "https://doi.org/10.1038/s41597-023-02344-3",
        },
      ],
    },
    map: createMapConfig({ assetId: "potential_of_wine_production" }),
  },
  {
    id: "proximity-to-nature",
    name: "Proximity to Nature",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle: "Distance to natural and near-natural landscapes.",
    metadata: {
      created: "29 June 2026",
      description: [
        {
          type: "paragraph",
          content:
            "The proximity to nature index represents the spatial distance to landscape areas that are more natural. Vineyards closer to these areas have greater potential access to ecosystem services associated with natural and semi-natural land cover.",
        },
        {
          type: "list",
          items: [
            [
              {
                text: "Lower values: ",
                weight: "semibold",
              },
              {
                text: "closer to more natural areas, such as bogs, forests and natural grasslands.",
              },
            ],
            [
              {
                text: "Higher values: ",
                weight: "semibold",
              },
              {
                text: "farther from these areas, for example in more intensive landscape settings.",
              },
            ],
          ],
        },
      ],
      rationale: [
        {
          type: "paragraph",
          content:
            "The influence of natural areas on vineyard landscapes depends strongly on distance. Benefits such as species dispersal, pollinator movement, pest regulation, microclimatic effects and water-related processes generally become less accessible as landscape patches become more isolated.",
        },
        {
          type: "paragraph",
          content:
            "The index identifies vineyards within easier reach of less modified landscapes, as well as vineyards where greater distance may reduce access to nearby ecosystem service benefits.",
        },
      ],
      inputData: [
        {
          type: "paragraph",
          content:
            "The natural and close-to-natural classes of naturalness, derived from land-use/land-cover maps of the European Alps Macro Region and the LUISA base map (Marsoner et al., 2023; European Commission, Joint Research Centre, 2021). The naturalness calculation was adapted from Paracchini and Capitani (2011).",
        },
      ],
      calculationProcess: [
        {
          type: "list",
          ordered: true,
          items: [
            "Use the 10 m naturalness map of the Alpine Space Cooperation Area to identify areas with lower degrees of human modification.",
            "Select the natural and close-to-natural classes using the classification of Paracchini and Capitani (2011) as source features for distance accumulation.",
            "For each 10 m cell, calculate the accumulated distance to the nearest less human-modified area.",
            "Resample the 10 m result to a 100 m grid using mean aggregation.",
            "Rescale the calculated values to a dimensionless index from 0 to 100 for display in WINEMAP.",
          ],
        },
      ],
      unit: "Dimensionless index (0–100)",
      keywords: [
        "Ecosystem services",
        "Distance to nature",
        "Naturalness",
        "Hemeroby",
        "Viticultural landscapes",
      ],
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3035",
      },
      contacts: [
        {
          organisation: "Universität Bayreuth",
          address: "Universitätsstraße 30, 95447 Bayreuth, Germany",
          email: "ecological.services@uni-bayreuth.de",
          phone: "+49 (0)921 / 55-2252",
        },
      ],
      references: [
        {
          citation:
            "European Commission, Joint Research Centre. (2021). The LUISA Base Map 2018: A Geospatial Data Fusion Approach to Increase the Detail of European Land Use/Land Cover Data. Publications Office.",
          href: "https://doi.org/10.2760/503006",
        },
        {
          citation:
            "Marsoner, T., Simion, H., Giombini, V., Egarter Vigl, L., & Candiago, S. (2023). A Detailed Land Use/Land Cover Map for the European Alps Macro Region. Scientific Data, 10(1), 468.",
          href: "https://doi.org/10.1038/s41597-023-02344-3",
        },
        {
          citation:
            "Paracchini, L., & Capitani, C. (2011). Implementation of a EU Wide Indicator for the Rural-Agrarian Landscape: In Support of COM(2006) 508 “Development of Agri-Environmental Indicators for Monitoring the Integration of Environmental Concerns into the Common Agricultural Policy”. Publications Office.",
          href: "https://doi.org/10.2788/26827",
        },
      ],
    },
    map: createMapConfig({ assetId: "proximity_to_nature" }),
  },
  {
    id: "recreation-flow",
    name: "Recreation Flow",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle: "",
    metadata: {
      created: "19-06-2026",
      description: [
        {
          type: "paragraph",
          content:
            "The recreation flow index quantifies the density of recreational paths and tracks within viticultural areas of the Alpine Space Cooperation Area. The dataset is developed using outdoor recreation track data from Outdooractive (Outdooractive, 2026) and vineyard areas in the Alpine Space cooperation areas. The indicator identifies vineyards that are crossed by a higher concentration of recreational paths and therefore assesses the potential interaction between viticultural landscapes and outdoor recreation.",
        },
      ],
      rationale: [
        {
          type: "paragraph",
          content:
            "Viticultural landscapes in the Alpine Space are often multifunctional areas where agricultural production, cultural landscapes, tourism and outdoor recreation overlap. A higher density of recreational paths within vineyard areas may indicate greater recreational accessibility, visibility and potential use of vineyard landscapes by hikers, cyclists and other outdoor users.",
        },
      ],
      inputData: [
        {
          type: "list",
          items: [
            "Outdoor recreation tracks are obtained from Outdooractive, an outdoor recreation platform providing track information for activities such as hiking, cycling, mountain biking, and trail running (Outdooractive, 2026).",
            "Viticultural areas are created by merging data from different sources: a specific land-use/land-cover map developed for the Alpine Space Cooperation Area (Marsoner et al., 2023), Copernicus High Resolution Layer Croplands product (Copernicus, 2025), and an improved version of Corine Land Cover (Pigaiani et al., 2021).",
          ],
        },
      ],
      calculationProcess: [
        {
          type: "list",
          ordered: true,
          items: [
            "Harmonise Outdooractive track geometries to a consistent line-based representation of recreational paths.",
            "Intersect the tracks with viticultural areas and retain the portions within vineyard landscapes at 100 m resolution.",
            "Calculate local path concentration using line-density analysis and divide by the viticultural area.",
          ],
        },
        {
          type: "paragraph",
          content:
            "Higher values identify vineyard areas with more outdoor recreation paths. Lower values indicate fewer or no recorded recreational paths.",
        },
        {
          type: "paragraph",
          content:
            "The calculated values are rescaled to a dimensionless index from 0 to 100 for display in WINEMAP.",
        },
      ],
      unit: "Dimensionless index (0–100)",
      keywords: [
        "Outdoor recreation",
        "Viticulture",
        "Path density",
        "Tourism",
        "Recreational accessibility",
        "Alpine Space",
      ],
      spatial: {
        resolution: "100 m",
        representation: "Grid",
        scope: "Alpine Space Cooperation Area",
        referenceSystem: "EPSG:3035",
      },
      contacts: [
        {
          organisation: "Universität Bayreuth",
          address: "Universitätsstraße 30, 95447 Bayreuth, Germany",
          email: "ecological.services@uni-bayreuth.de",
          phone: "+49 (0)921 / 55-2252",
        },
      ],
      references: [
        {
          citation:
            "Copernicus Land Monitoring Service. (2025). High Resolution Layer Croplands: Crop Types. European Environment Agency.",
        },
        {
          citation:
            "Marsoner, T., Simion, H., Giombini, V., Egarter Vigl, L., & Candiago, S. (2023). A Detailed Land Use/Land Cover Map for the European Alps Macro Region. Scientific Data 10 (1), 468.",
          href: "https://doi.org/10.1038/s41597-023-02344-3",
        },
        {
          citation:
            "Outdooractive. (2026). Outdoor recreation tracks and route data. Outdooractive platform.",
        },
        {
          citation:
            "Pigaiani, C., Batista e Silva, F., Baranzelli, C., & Lavalle, C. (2021). The LUISA Base Map 2018. Publications Office of the European Union / Joint Research Centre.",
        },
      ],
    },
    map: createMapConfig({ assetId: "recreation_flow" }),
  },
];

export const getIndicatorsByCategory = (category: IndicatorCategory) =>
  Indicators.filter((indicator) => indicator.category === category);

export const getIndicatorsByApp = (app: AppId) =>
  Indicators.filter((indicator) => indicator.apps.includes(app));

export const getIndicatorsWithMap = () =>
  Indicators.filter((indicator) => indicator.map != null);

export const getIndicatorsWithMapByCategory = (category: IndicatorCategory) =>
  Indicators.filter(
    (indicator) => indicator.category === category && indicator.map != null,
  );

export const getIndicatorsWithMapByApp = (app: AppId) =>
  Indicators.filter(
    (indicator) => indicator.apps.includes(app) && indicator.map != null,
  );

export const getIndicatorById = (id: string) =>
  Indicators.find((indicator) => indicator.id === id);

export const getIndicatorMapLayer = (
  indicator: Indicator,
  options: {
    scenarioId?: string;
    periodId?: string;
  } = {},
) => {
  if (!indicator.map) return undefined;

  const { scenarioId, periodId } = options;

  return indicator.map.layers.find((layer) => {
    const scenarioMatches =
      scenarioId == null || layer.scenarioId === scenarioId;
    const periodMatches = periodId == null || layer.periodId === periodId;
    return scenarioMatches && periodMatches;
  });
};
