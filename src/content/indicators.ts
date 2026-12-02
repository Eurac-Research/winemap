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

export type RichTextSegment = {
  text: string;
  href?: string;
  weight?: "normal" | "semibold" | "bold";
  style?: "normal" | "italic";
};

export type RichTextContent = string | RichTextSegment | RichTextSegment[];

export type IndicatorReference = {
  label: string;
  href?: string;
};

export type IndicatorReferenceContent = string | IndicatorReference;

/** Inline formatting shared by metadata paragraphs, lists, tables and equations. */
export type MetadataInline = string | RichTextSegment[];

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
  created: string;
  description: MetadataBlock[];
  rationale: MetadataBlock[];
  inputData: MetadataBlock[];
  calculationProcess: MetadataBlock[];
  unit: string;
  keywords: string[];
  spatial: {
    resolution: string;
    representation: string;
    scope: string;
    referenceSystem: string;
    extent: {
      north: number;
      south: number;
      west: number;
      east: number;
      unit: string;
    };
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
  metadata?: IndicatorMetadata;
  description?: string[];
  methodology?: RichTextContent[];
  references?: IndicatorReferenceContent[];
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
        extent: {
          north: 3079275,
          south: 2209275,
          west: 3802340,
          east: 4910340,
          unit: "m",
        },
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
    description: [
      "Precipitation shows the average yearly total of rain and snowfall, with snow expressed as its equivalent amount of liquid water, in millimetres (mm). One millimetre equals one litre of water per square metre: a value of 600 mm means an average annual input of 600 litres per square metre.",
      "Higher values mean more precipitation over the year, but timing matters. A place with wet winters can still have dry summers, while rain near harvest can increase disease pressure. Some water runs off or drains away before vines can use it.",
    ],
    methodology: [
      "Annual precipitation totals are summarised over the selected 30-year period; the value is a yearly average, not the total for all 30 years. Future values depend on the selected emissions scenario.",
      "The map uses a continuous scale, with no fixed wet or dry suitability classes. Annual totals do not show the length of dry spells or rainfall intensity. Use the Dryness Index alongside this map to consider seasonal water supply together with water demand.",
    ],
    references: [],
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
    description: [
      "The Huglin Index (HI) describes the heat available for grape growth and ripening from April to September in the Northern Hemisphere. It combines average and maximum daily temperatures above a 10 °C reference with an adjustment for day length.",
      "Higher values mean more accumulated warmth and generally more scope for later-ripening varieties. For example, 1700 falls in the map's Cool class, while 2300 is Warm temperate. More heat is not automatically better: it can also speed ripening and make it harder to retain acidity.",
      "The classes describe broad climatic conditions, not guaranteed suitability or wine quality. Variety, water supply, soils and vineyard management also matter. The map summarises the selected climate period and scenario, so individual vintages can be cooler or warmer.",
    ],
    methodology: [
      "Daily heat contributions are added from 1 April to 30 September, with a latitude-based day-length adjustment. The result is a seasonal heat sum, shown as GDD (degree-days) on this map, rather than a temperature in °C. Its calculation differs from the Winkler growing degree-day index.",
      "Reading the map classes (each lower limit is included; each upper limit is excluded):",
      "Below 1200 — Too cool: very limited heat for reliable ripening of most wine-grape varieties.",
      "1200–1500 — Very cool: a short supply of heat, generally favouring very early-ripening varieties.",
      "1500–1800 — Cool: more scope for early-ripening varieties; later varieties may struggle to ripen consistently.",
      "1800–2100 — Temperate: moderate heat availability, allowing a broader range of ripening times.",
      "2100–2400 — Warm temperate: greater heat availability, making later-ripening varieties more feasible.",
      "2400–2700 — Warm: abundant heat; retaining acidity and avoiding excessively rapid ripening become more important.",
      "2700–3000 — Very warm: very high heat availability, with greater challenges for varieties suited to cooler conditions.",
      "3000 and above — Too hot: the map's highest heat class, signalling strong heat-related challenges. It is not an absolute limit beyond which vines cannot grow.",
      "These are the classes used in Winemap. The extra splits at 1200 and 2700, and the label Too hot, extend the original six-class climatic classification. HI does not measure individual heatwaves or drought.",
    ],
    references: [
      {
        label:
          "OIV (2012): Guidelines for vitiviniculture zoning — climate indices",
        href: "https://www.oiv.int/node/3271",
      },
      {
        label:
          "Tonietto & Carbonneau (2004): A multicriteria climatic classification system for grape-growing regions worldwide",
        href: "https://doi.org/10.1016/j.agrformet.2003.06.001",
      },
    ],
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
    description: [
      "The Cool Night Index (CNI) describes how cool nights are around grape ripening. For the Northern Hemisphere, it is the average of daily minimum temperatures in September, expressed in °C. A value of 13 °C means the daily low averages 13 °C; some nights will be warmer and others colder.",
      "Lower values mean cooler nights, which can help grapes retain acidity and support colour and aroma development. Higher values mean warmer nights. The effect depends on the variety and daytime conditions, so cooler does not always mean better wine.",
    ],
    methodology: [
      "The standard index uses September in the Northern Hemisphere and March in the Southern Hemisphere as a common reference month. The map summarises these conditions for the selected climate period and scenario.",
      "Reading the map classes (each lower limit is included; each upper limit is excluded):",
      "Below 12 °C — Very cool: pronounced night-time cooling; sufficient daytime warmth is still needed for ripening.",
      "12–14 °C — Cool: cool nights that can favour acidity retention and colour and aroma development.",
      "14–18 °C — Temperate: milder nights, with less cooling during the ripening period.",
      "18 °C and above — Warm: warm nights that can increase acid loss and limit colour development in some varieties.",
      "This is neither the coldest night nor the difference between day and night temperatures. Grapes harvested before or after September may experience different ripening conditions from those represented by the index.",
    ],
    references: [
      {
        label:
          "OIV (2012): Guidelines for vitiviniculture zoning — climate indices",
        href: "https://www.oiv.int/node/3271",
      },
      {
        label:
          "Tonietto & Carbonneau (2004): A multicriteria climatic classification system for grape-growing regions worldwide",
        href: "https://doi.org/10.1016/j.agrformet.2003.06.001",
      },
    ],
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
    description: [
      "The Dryness Index (DI) estimates the balance between water supply and potential water use during the growing season. It combines an assumed starting soil water reserve with precipitation, then subtracts water potentially used by vines and lost through evaporation from the soil. Values are expressed in millimetres (mm).",
      "Lower values mean drier conditions and greater potential water shortage. A negative value, such as −80 mm, means estimated water demand exceeds supply by 80 mm under the index's assumptions; it does not mean the soil contains a negative amount of water. Positive values indicate a remaining water balance.",
      "DI helps compare drought pressure between regions and climate periods. It is not a measurement of soil moisture in a particular vineyard or an irrigation requirement: soil depth, rooting, rainfall timing and management affect the water vines actually receive.",
    ],
    methodology: [
      "The standard method tracks the water balance from April to September in the Northern Hemisphere, starting with a useful soil water reserve of 200 mm. It accounts for rainfall, potential vine transpiration (water released through leaves) and soil evaporation. The end-of-season balance gives the index.",
      "Reading the map classes (each lower limit is included; each upper limit is excluded):",
      "Below −100 mm — Very dry: a large potential water deficit; water shortage can strongly constrain growth and ripening.",
      "−100 to 50 mm — Moderately dry: conditions range from a water deficit to a small remaining balance. Some water stress is possible; its effects depend on timing and severity.",
      "50–150 mm — Subhumid: a positive water balance, generally suggesting less seasonal drought pressure.",
      "150 mm and above — Humid: a large remaining water balance. Water shortage is less likely under the model assumptions, but drainage and disease pressure may still matter.",
      "The map represents the selected climate period and scenario, not the conditions in every year. Even a positive seasonal balance can hide a dry spell during a sensitive growth stage.",
    ],
    references: [
      {
        label:
          "OIV (2012): Guidelines for vitiviniculture zoning — climate indices",
        href: "https://www.oiv.int/node/3271",
      },
      {
        label:
          "Tonietto & Carbonneau (2004): A multicriteria climatic classification system for grape-growing regions worldwide",
        href: "https://doi.org/10.1016/j.agrformet.2003.06.001",
      },
    ],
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
    description: [
      "Exposure refers to the extent and type of significant climate changes or events that a system experiences. As such, it describes the expected changes in climatic conditions in a particular area. This can include various aspects of weather and climate, from long-term shifts in average temperatures and rainfall to the occurrence of specific weather events. The level of exposure an area faces depends both on wider global climate change patterns and its specific geographical location. It focuses on the general trends and magnitude of these climatic shifts.",
      "For European wine regions, higher levels of climate exposure are frequently observed in Southern and Eastern European areas, particularly in mountainous terrains. This indicates that these regions are expected to experience more significant climatic changes. Conversely, regions influenced by strong oceanic climates or located at higher latitudes generally experience lower levels of exposure.",
    ],
    methodology: [],
    references: [],
  },
  {
    id: "sensitivity-index",
    name: "Sensitivity",
    category: "vulnerability",
    apps: [],
    subtitle: "The degree to which a system is impacted by climate change.",
    description: [
      "Sensitivity is defined as the degree to which a system is influenced or affected by climate-related changes, whether positively or negatively. This impact can be direct, such as changes in the growth of certain plants due to temperature shifts, or indirect, like the damage caused by increased flooding. Not every part of a system will be affected in the same way by every climate stimulus. Essentially, it highlights how a system's unique characteristics determine its reaction to different climatic conditions.",
      "Many Southern European wine regions often show higher sensitivity to climate changes. This is frequently linked to a limited range of grape varieties or existing warm conditions that are already close to the optimal growing limits of cultivated varieties. However, areas with lower sensitivity can also be found in Southern Europe and some higher latitude regions exhibit increased sensitivity.",
    ],
    methodology: [],
    references: [],
  },
  {
    id: "adaptive-capacity-index",
    name: "Adaptive Capacity",
    category: "vulnerability",
    apps: [],
    subtitle: "The ability of a system to adapt to climate change.",
    description: [
      "Adaptive capacity is the ability of a system to adjust to climate change, to reduce potential harm, take advantage of new opportunities, or manage the consequences. It shows a region's readiness and potential to successfully respond to a changing climate. This capacity is essential for developing and putting into practice effective strategies to deal with climate change. It may include a wide range of a region's resources and strengths, such as its financial stability, natural resources, physical infrastructure, social networks, and human knowledge and skills, all of which contribute to its ability to respond to climate impacts.",
      "European wine regions with elevated adaptive capacity are typically found in mountainous regions, particularly in the central-southern European alpine areas. This suggests these regions have a greater potential and readiness to adjust to climate change. In contrast, parts of central Southern Europe and Eastern Europe tend to have lower adaptive capacity. Many regions at higher latitudes generally fall into a moderate adaptive capacity range.",
    ],
    methodology: [],
    references: [],
  },
  {
    id: "vulnerability",
    name: "Vulnerability",
    category: "vulnerability",
    apps: [],
    subtitle:
      "The susceptibility of a system to the negative effects of climate change.",
    description: [
      "Vulnerability describes how susceptible a system, such as a community, an environment, or an economy, is to the negative effects of climate change, including extreme weather and changing climate patterns. It provides an overall understanding of the expected level of negative effects on a system due to external pressures. When assessing vulnerability, experts consider how much a system is exposed to climate changes, how sensitive it is to those changes, and its ability to adapt. Vulnerability thus brings together the concepts of exposure, sensitivity, and adaptive capacity.",
      "Southern and Eastern European wine regions tend to show the highest vulnerability to climate change. This means these areas are considered most susceptible to negative climate impacts. Regions situated in cooler, higher latitude zones or certain mountainous areas often demonstrate lower to moderate levels of vulnerability.",
    ],
    methodology: [],
    references: [],
  },
  {
    id: "dem",
    name: "Digital Elevation Model",
    category: "topography",
    apps: ["environment-browser"],
    subtitle: "Digital Elevation Model for Europe.",
    description: [
      "The Digital Elevation Model represents terrain elevation above sea level. It provides the topographic baseline used to derive terrain-related indicators such as slope, aspect, and potential solar radiation.",
    ],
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
    description: [
      "Aspect describes the compass direction that a terrain surface faces. In viticulture it is relevant because slope orientation influences incoming solar radiation, microclimate, evapotranspiration, and ripening conditions.",
    ],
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
    description: [
      "Slope measures the steepness of terrain. It affects mechanization, erosion risk, drainage, solar exposure, and the practical management conditions of vineyard landscapes.",
    ],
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
    description: [
      "Potential solar radiation estimates the amount of incoming solar energy that terrain can receive based on topography. It helps describe local growing conditions shaped by elevation, slope, and aspect.",
    ],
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
    description: [
      "The Naturalness indicator represents the degree to which landscapes are characterized by natural or semi-natural ecosystems as opposed to intensively used or artificial land uses. Natural and semi-natural areas play a fundamental role in maintaining biodiversity, ecological processes, and ecosystem resilience.",
      "Landscapes with higher naturalness typically provide more stable habitats, support greater species diversity, and enhance regulating ecosystem services such as pest control, pollination, and climate regulation. In agricultural regions, nearby natural areas can increase ecological resilience and adaptive capacity. The indicator is expressed on a 0–100 scale, where higher values indicate landscapes with a higher degree of naturalness and ecological integrity.",
    ],
    methodology: [
      "The indicator is derived from a land use/land cover classification reclassified according to a seven-level hemeroby (naturalness) scale ranging from artificial to natural ecosystems (RÃ¼disser et al., 2012). The original classification was reversed to ensure that higher values correspond to higher naturalness. The classification was further enhanced by integrating Natura 2000 areas and High Nature Value (HNV) farmland, each contributing an additional score. The resulting values were standardized to a 0–100 index and mapped at 100 m spatial resolution.",
    ],
    references: [
      "RÃ¼disser, J., Tasser, E., & Tappeiner, U. (2012). Distance to natureâ€”a new biodiversity relevant environmental indicator set at the landscape level. Ecological Indicators, 15(1), 208-216 doi.org/10.1016/j.ecolind.2011.09.027",
      "EU, Copernicus Land Monitoring Service. (2019). European Environment Agency (EEA)-dataset: CORINE land cover-2018, version 2020_20u1. https://land.copernicus.eu/pan-european/corine-land-cover",
      "European Environment Agency (EEA)-dataset: High Nature Value (HNV) farmland 2012 (100 m) accounting version, Nov. 2017. European Environment Agency. Available at https://www.eea.europa.eu/en/datahub/datahubitem-view/1bd26e8f-8ea0-45e0-b6bf-9ed2baff5d28?activeAccordion=1070000 (Accessed 11/2024) (eea_r_3035_100_m_hnv-farm-2012-acc_p_2012_v01_r00)",
      "European Environment Agency (EEA)-dataset: Natura 2000 (vector) - version 2017, Mar. 2018. European Environment Agency. Available at https://www.eea.europa.eu/en/datahub/datahubitem-view/6fc8ad2d-195d-40f4-bdec-576e7d1268e4?activeAccordion=1091667. (Accessed 11/2024) (eea_v_3035_100_k_natura2000_p_2022_v01_r00)",
    ],
    map: createMapConfig({ assetId: "naturalness_hemeroby" }),
  },
  {
    id: "distance-to-nature",
    name: "Land use integrity",
    category: "ecosystem-conditions",
    apps: ["environment-browser"],
    subtitle:
      "Degree of landscape integrity based on proximity to natural and near-natural habitats.",
    description: [
      "The Land Use Integrity indicator reflects the structural and ecological integrity of landscapes based on their proximity to natural and near-natural habitats. The spatial arrangement of ecosystems and their connectivity strongly influence biodiversity, ecological processes, and the provision of ecosystem services.",
      "Landscapes located closer to natural habitats tend to support higher species diversity, improved dispersal processes, and enhanced ecological resilience. Natural and semi-natural areas can function as refuges, stepping stones, and habitat corridors within otherwise intensively used landscapes. The indicator is expressed on a 0–100 scale, where higher values indicate higher land use integrity and closer proximity to natural habitats.",
    ],
    methodology: [
      "The indicator is based on the distance-to-nature concept described by RÃ¼disser et al. (2012). It combines two components: (1) the degree of naturalness derived from land use classification and (2) the average distance to the nearest natural or near-natural habitat patch. Naturalness was classified using a seven-stage qualitative scale, and distances were calculated spatially for each raster cell. The combined index was transformed so that higher values represent higher landscape integrity (i.e., shorter distance to natural habitats). Results were standardized to a 0–100 scale and mapped at 100 m resolution.",
    ],
    references: [
      "RÃ¼disser, J., Tasser, E., & Tappeiner, U. (2012). Distance to natureâ€”a new biodiversity relevant environmental indicator set at the landscape level. Ecological Indicators, 15(1), 208-216 doi.org/10.1016/j.ecolind.2011.09.027",
      "EU, Copernicus Land Monitoring Service. (2019). European Environment Agency (EEA)-dataset: CORINE land cover-2018, version 2020_20u1. https://land.copernicus.eu/pan-european/corine-land-cover",
    ],
    map: createMapConfig({ assetId: "distancetonature" }),
  },
  {
    id: "landuse-diversity",
    name: "Land use diversity",
    category: "ecosystem-conditions",
    apps: ["environment-browser"],
    subtitle:
      "Landscape heterogeneity based on the diversity and distribution of land cover types.",
    description: [
      "The Land Use Diversity indicator represents the heterogeneity of landscapes in terms of the variety and relative distribution of land use and land cover classes. Landscape heterogeneity is widely recognized as an important factor supporting biodiversity, ecological stability, and multifunctionality.",
      "More diverse landscapes often provide a broader range of habitats and ecological niches, enhancing ecosystem functioning and resilience. Heterogeneous landscapes are also better able to support multiple ecosystem services simultaneously. The indicator is expressed on a 0–100 scale, where higher values indicate greater landscape complexity and diversity.",
    ],
    methodology: [
      "Land use diversity was calculated at 100 m resolution using a diversity index that accounts for both richness (number of land use classes) and relative abundance (area coverage). Simpson-based diversity calculations were applied within a defined spatial unit (1 ha), using the proportion of each land use type relative to the total area. The resulting diversity values were standardized to a 0–100 index scale.",
    ],
    references: [
      "Comer D., Greene, S. (2015). The development and application of a land use diversity index for Oklahoma City, OK. Applied Geography, 60, 46-57 doi.org/10.1016/j.apgeog.2015.02.015",
      "EU, Copernicus Land Monitoring Service. (2019). European Environment Agency (EEA)-dataset: CORINE land cover-2018, version 2020_20u1. https://land.copernicus.eu/pan-european/corine-land-cover",
    ],
    map: createMapConfig({ assetId: "landuse_diversity_sh" }),
  },
  {
    id: "pollination",
    name: "Pollination",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle:
      "Relative potential for pollination service provision in agricultural areas.",
    description: [
      "The Pollination indicator represents the relative potential of ecosystems to support insect-mediated crop pollination. Pollination by wild insects—particularly bees—is a crucial regulating ecosystem service with significant ecological and economic importance, as many agricultural crops depend on insect pollination to maintain stable yields and product quality.",
      "Healthy ecosystems provide floral resources, nesting habitats, and suitable microclimatic conditions that sustain pollinator populations. Landscapes rich in semi-natural habitats generally support higher pollinator abundance and diversity, thereby increasing pollination potential in nearby agricultural areas. The indicator expresses the relative capacity of a landscape to sustain pollination services on a standardized 0–100 scale, where higher values indicate more favorable ecological conditions for supporting wild pollinator communities.",
    ],
    methodology: [
      "The indicator focuses on wild bees as key pollinators and models pollination potential based on habitat suitability and landscape configuration. The assessment integrates habitat-specific availability of floral resources and nesting opportunities, climatic suitability derived from temperature and solar irradiance (represented through an annually averaged pollinator activity coefficient), and a distance-decay function reflecting decreasing pollination service delivery with increasing distance from natural and semi-natural habitats. The resulting spatial layers were combined and standardized to a 0–100 index, where higher values indicate greater potential to support pollination services.",
    ],
    references: [
      "Zulian G, Maes J, Paracchini M. L. 2013 Linking Land Cover Data and Crop Yields for Mapping and Assessment of Pollination Services in Europe. Land 2013, 2, 472-492; doi:10.3390/land2030472",
      "Vallecillo S, La Notte A, Polce C, Zulian G, Alexandris N, Ferrini S, Maes J. 2018. Ecosystem services accounting: Part I - Outdoor recreation and crop pollination, EUR 29024 EN; Publications Office of the European Union, Luxembourg, doi:10.2760/619793, JRC110321",
      "Zulian G, Paracchini M, Maes J, Liquete Garcia M. ESTIMAP: Ecosystem services mapping at European scale. EUR 26474. Luxembourg (Luxembourg): Publications Office of the European Union; 2013. JRC87585 10.2788/64713",
      "Marsoner, T., Simion, H., Giombini, V. et al. A detailed land use/land cover map for the European Alps macro region. Sci Data 10, 468 (2023). https://doi.org/10.1038/s41597-023-02344-3",
      "Fick, S.E. and R.J. Hijmans, 2017. WorldClim 2: new 1km spatial resolution climate surfaces for global land areas. International Journal of Climatology, 37(12): 4302-4315",
      "EU, Copernicus Land Monitoring Service. European Environment Agency (EEA) -Dataset: Riparian Zones status 2018 https://land.copernicus.eu/local/riparian-zones/riparian-zones-2018 (2021)",
    ],
    map: createMapConfig({ assetId: "relative_pollination_potential" }),
  },
  {
    id: "erosion-control",
    name: "Soil Erosion Control",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle:
      "Relative capacity of ecosystems to prevent soil loss from water and wind erosion.",
    description: [
      "The Soil Erosion Control indicator represents the capacity of ecosystems to prevent soil loss caused by water and wind erosion. Soil erosion is a major environmental concern that affects soil fertility, agricultural productivity, water quality, and long-term landscape stability.",
      "Vegetation cover plays a central role in stabilizing soils by intercepting rainfall, reducing surface runoff, improving soil structure, and protecting against wind exposure. Landscapes with well-established vegetation and favorable terrain characteristics generally provide stronger erosion control services. The indicator is expressed on a 0–100 scale, where higher values indicate greater capacity of ecosystems to protect soils from erosion.",
    ],
    methodology: [
      "Soil erosion risk was estimated using the Revised Universal Soil Loss Equation (RUSLE). The model incorporates rainfall erosivity, soil erodibility, topographic factors (slope length and steepness), vegetation cover, and land management practices. Vegetation cover and erosion-control practice factors were represented using proxy values derived from land cover datasets. The resulting erosion control capacity was standardized to a 0–100 index, with higher values indicating stronger erosion mitigation potential.",
    ],
    references: [
      "Fu, B., Liu, Y. LÃ¼, Y., He, C. Zeng, Y., Wu, B., (2011). Assessing the soil erosion control service of ecosystems change in the Loess Plateau of China. Ecological Complexity (8), Issue 4, 284-293. https://doi.org/10.1016/j.ecocom.2011.07.003.",
      "Guerra, Carlos A., Maes, J. Geijzendorffer, I. Metzger, M.J. (2016). An assessment of soil erosion prevention by vegetation in Mediterranean Europe: Current trends of ecosystem service provision. Ecological Indicators (60), 213-222. https://doi.org/10.1016/j.ecolind.2015.06.043",
      "Laaich, H. et al. (2016). Soil erodibility mapping using three approaches in the Tangiers province Ã¢â‚¬â€œNorthern Morocco. International Soil and Water Conservation Research (4), 159Ã¢â‚¬â€œ167.",
      "Panagos, P. et al. (2015). Estimating the soil erosion cover-management factor at the European scale. Land Use Policy (48), 38Ã¢â‚¬â€œ50.",
      "Marsoner, T., Simion, H., Giombini, V. et al. A detailed land use/land cover map for the European Alps macro region. Sci Data 10, 468 (2023). https://doi.org/10.1038/s41597-023-02344-3",
      "Marchi, M., Castellanos-Acuna, D., Hamann, A., Wang, T., Ray, D. Menzel, A. 2020. ClimateEU, scale-free climate normals, historical time series, and future projections for Europe. Scientific Data 7: 428. doi: 10.1038/s41597-020-00763-0",
      "Poggio, L., de Sousa, L. M., Batjes, N. H., Heuvelink, G. B. M., Kempen, B., Ribeiro, E., and Rossiter, D., 2021. SoilGrids 2.0: producing soil information for the globe with quantified spatial uncertainty. SOIL, 7, 217Ã¢â‚¬â€œ240. https://doi.org/10.5194/soil-7-217-2021",
      "Fick, S.E. and R.J. Hijmans, 2017. WorldClim 2: new 1km spatial resolution climate surfaces for global land areas. International Journal of Climatology, 37(12): 4302-4315",
      "European Environment Agency, 2016. EU-DEM v1.1. Copernicus Land Monitoring Service. https://sdi.eea.europa.eu/catalogue/srv/api/records/3473589f-0854-4601-919e-2e7dd172ff50",
    ],
    map: createMapConfig({ assetId: "soil_erosion_prevention" }),
  },
  {
    id: "pest-control",
    name: "Pest control",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle:
      "Relative potential to sustain natural pest control in agricultural areas.",
    description: [
      "The Pest Control indicator represents the relative potential of agricultural landscapes to sustain natural pest regulation by beneficial organisms. Natural pest control is an important regulating ecosystem service that supports sustainable agriculture by reducing reliance on chemical pesticides and enhancing agroecosystem resilience.",
      "Semi-natural habitats such as hedgerows, woodlands, and grasslands provide refuge, breeding sites, and food resources for natural enemies of crop pests. Landscape heterogeneity and connectivity strongly influence the effectiveness of this service. The indicator reflects the capacity of landscapes to support biologically based pest regulation and is expressed on a 0–100 scale, where higher values indicate greater natural pest control potential.",
    ],
    methodology: [
      "The indicator is based on a pan-European spatial model linking landscape structure to pest control potential. The model integrates the composition and abundance of semi-natural habitats, their spatial configuration, and distance from agricultural fields. Empirical field survey data quantifying habitat-specific contributions to natural enemy populations were incorporated. Agricultural areas within the study region were extracted and standardized to a 0–100 index scale.",
    ],
    references: [
      "Rega, C. et al. (2018). A pan-European model of landscape potential to support natural pest control services. Ecological Indicators, 90: 653-664. doi.org/10.1016/j.ecolind.2018.03.075, https://publications.jrc.ec.europa.eu/repository/handle/JRC111488",
    ],
    map: createMapConfig({ assetId: "pest_control_index_masked" }),
  },
  {
    id: "net-primary-production",
    name: "Net primary production",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle: "Thermal growing conditions and ripening suitability",
    description: [
      "The Net Primary Production (NPP) indicator represents the amount of carbon fixed by vegetation through photosynthesis and available for plant growth. It is a fundamental measure of ecosystem productivity and reflects the capacity of ecosystems to generate biomass.",
      "Higher NPP values indicate more productive ecosystems with favorable growing conditions, contributing to carbon sequestration, biomass availability, and overall ecosystem functioning. The indicator is expressed on a standardized 0–100 scale, where higher values correspond to greater ecosystem productivity.",
    ],
    methodology: [
      "Annual Net Primary Production (g C/mÂ²/year) was derived from Gross Primary Production using a Carbon Use Efficiency factor of 0.5. The original EEA dataset (2018–2022) was averaged across the five-year period for the study area. The resulting values were standardized to a 0–100 index scale.",
    ],
    references: [
      "European Environment Agency, 2023. Medium Resolution Net Primary Production [Dataset]- NPP, raster 196m version 1, Nov. 2023. European Environment Agency. Available at: https://sdi.eea.europa.eu/catalogue/srv/api/records/28d6b823-e2fd-4bf4-a6aa-cb6a359c52da?language=all (Accessed: 01/2025)(eea_r_3035_196_m_modis-npp_p_2000-2022_v01_r00)",
    ],
    map: createMapConfig({ assetId: "netprimaryproduction" }),
  },
  {
    id: "outdoor-recreation",
    name: "Outdoor recreation",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle:
      "Relative potential of landscapes to provide accessible nature-based recreation opportunities.",
    description: [
      "The Outdoor Recreation indicator represents the relative capacity of ecosystems to provide nature-based recreational opportunities. Access to natural and semi-natural environments contributes substantially to physical health, mental well-being, and overall quality of life.",
      "Recreational attractiveness depends on multiple landscape characteristics, including naturalness, scenic diversity, terrain features, water presence, and accessibility. Areas combining ecological value with good accessibility typically offer higher recreational potential. The indicator is expressed on a 0–100 scale, where higher values indicate greater potential to support outdoor recreational activities.",
    ],
    methodology: [
      "The model integrates six spatial components: degree of naturalness, presence of protected areas (e.g., Natura 2000), presence of water bodies, landscape diversity, terrain ruggedness, and density of mountain peaks. Accessibility weighting was applied to account for proximity to infrastructure and settlements. The composite indicator was standardized to a 0–100 scale.",
    ],
    references: [
      'Schirpke, Uta, et al. "Revealing spatial and temporal patterns of outdoor recreation in the European Alps and their surroundings." Ecosystem services 31 (2018): 336-350.',
      "EU, Copernicus Land Monitoring Service. (2019). European Environment Agency (EEA)-dataset: CORINE land cover-2018, version 2020_20u1. https://land.copernicus.eu/pan-european/corine-land-cover",
      "European Environment Agency (EEA)-dataset: Natura 2000 (vector) - version 2017, Mar. 2018. European Environment Agency. Available at https://www.eea.europa.eu/en/datahub/datahubitem-view/6fc8ad2d-195d-40f4-bdec-576e7d1268e4?activeAccordion=1091667.(eea_v_3035_100_k_natura2000_p_2022_v01_r00)",
      "European Environment Agency, 2016. EU-DEM v1.1. Copernicus Land Monitoring Service. https://sdi.eea.europa.eu/catalogue/srv/api/records/3473589f-0854-4601-919e-2e7dd172ff50",
      "OpenStreetMap contributors. Country shapefiles [Data files from 01.2020]. Retrieved from https://download.geofabrik.de (2020)",
    ],
    map: createMapConfig({ assetId: "outdoor_recreation_index" }),
  },
  {
    id: "landscape-aesthetics",
    name: "Landscape aesthetics",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle:
      "Relative scenic value of landscapes based on visibility and landscape composition.",
    description: [
      "The Landscape Aesthetics indicator represents the relative scenic value of landscapes. Scenic beauty influences human well-being, recreational behavior, and regional attractiveness, and is therefore an important cultural ecosystem service.",
      "Landscape aesthetics depend on both intrinsic landscape characteristics and visibility. Diverse, natural, and visually structured environments are generally perceived as more attractive. The indicator is expressed on a 0–100 scale, where higher values indicate landscapes with higher relative scenic quality.",
    ],
    methodology: [
      "The indicator combines a visibility analysis and an assessment of landscape beauty. Visibility was calculated using observer points distributed across raster cells and built-up areas, including population-weighted locations. Landscape beauty was estimated using proxy values assigned to land cover types and applying focal statistics within a 500 m radius to account for the perception of surrounding landscapes. User-generated Flickr photo data were additionally considered as a proxy for perceived attractiveness. Results were standardized to a 0–100 scale.",
    ],
    references: [
      "GarcÃ­a, A. M., SantÃ©, I., Loureiro, X. & Miranda, D. Green infrastructure spatial planning considering ecosystem services assessment and trade-off analysis. Application at landscape scale in Galicia region (NW Spain). Ecosystem Services 43, 101115 (2020).",
      "Schirpke, U. Effects of past landscape changes on aesthetic landscape values in the European Alps. Landscape and Urban Planning 13 (2021).",
      "Marsoner, T., Simion, H., Giombini, V. et al. A detailed land use/land cover map for the European Alps macro region. Sci Data 10, 468 (2023). https://doi.org/10.1038/s41597-023-02344-3",
      "European Environment Agency, 2016. EU-DEM v1.1. Copernicus Land Monitoring Service. https://sdi.eea.europa.eu/catalogue/srv/api/records/3473589f-0854-4601-919e-2e7dd172ff50",
      "Schirpke, U., Meisch, C., Marsoner, T. & Tappeiner, U. Revealing spatial and temporal patterns of outdoor recreation in the European Alps and their surroundings. Ecosystem Services 31, 336â€“350 (2018).",
    ],
    map: createMapConfig({ assetId: "landscape_aesthetics_index" }),
  },
  {
    id: "habitat-provision",
    name: "Habitat Provision",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle: "",
    description: [],
    methodology: [],
    references: [],
    map: createMapConfig({ assetId: "habitat_provision" }),
  },
  {
    id: "local-water-recharge",
    name: "Local Water Recharge",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle: "",
    description: [],
    methodology: [],
    references: [],
    map: createMapConfig({ assetId: "local_recharge" }),
  },
  {
    id: "persistence-vineyards",
    name: "Persistence of Vineyard Landscapes",
    category: "ecosystem-services",
    apps: ["environment-browser"],
    subtitle: "",
    description: [],
    methodology: [],
    references: [],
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
        extent: {
          north: 3141475,
          south: 2130375,
          west: 3754140,
          east: 4927040,
          unit: "m",
        },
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
    description: [],
    methodology: [],
    references: [],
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
        extent: {
          north: 3079275,
          south: 2209275,
          west: 3802340,
          east: 4910340,
          unit: "m",
        },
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
    description: [],
    methodology: [],
    references: [],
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
