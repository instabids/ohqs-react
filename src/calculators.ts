/**
 * Zero-dependency pure-math residential trade geometry, sizing, and material-quantity calculators.
 *
 * Maintained openly by InstaBids Labs, Inc. (MIT License).
 * Strictly computes physical dimensions, engineering sizing, and material quantities — zero pricing.
 */

export const VERSION = "1.0.0";

export const GAL_PER_CUFT = 7.480519;
export const LITERS_PER_GAL = 3.785412;
export const SQFT_PER_ACRE = 43560.0;
export const SQFT_PER_SQM = 10.76391;
export const CUFT_PER_CUYD = 27.0;
export const CUFT_PER_CUM = 35.314667;

function assertPositive(value: number, name: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a finite number > 0`);
  }
  return value;
}

function assertNonNegative(value: number, name: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a finite number >= 0`);
  }
  return value;
}

function roundTo(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round((value + Math.sign(value) * Number.EPSILON) * factor) / factor;
}

function ceilSafe(value: number): number {
  return Math.ceil(roundTo(value, 9));
}

// --- Roofing & Exterior ---

export interface RoofPitchInput {
  riseIn: number;
  runIn?: number;
}
export interface RoofPitchResult {
  pitchRatio: string;
  risePer12: number;
  angleDegrees: number;
  slopePercent: number;
  pitchMultiplier: number;
}
export function roofPitch(input: RoofPitchInput): RoofPitchResult {
  const rise = assertNonNegative(input.riseIn, "riseIn");
  const run = assertPositive(input.runIn ?? 12, "runIn");
  const ratio12 = (rise / run) * 12;
  const angleDeg = (Math.atan2(rise, run) * 180) / Math.PI;
  const slopePct = (rise / run) * 100;
  const multiplier = Math.hypot(rise, run) / run;
  return {
    pitchRatio: `${roundTo(ratio12, 2)}/12`,
    risePer12: roundTo(ratio12, 2),
    angleDegrees: roundTo(angleDeg, 2),
    slopePercent: roundTo(slopePct, 2),
    pitchMultiplier: roundTo(multiplier, 4),
  };
}

export interface RoofSquaresInput {
  footprintSqft: number;
  pitchRisePer12?: number;
  wastePercent?: number;
  bundlesPerSquare?: number;
  underlaymentSqftPerRoll?: number;
}
export interface RoofSquaresResult {
  pitchMultiplier: number;
  slopedSqft: number;
  totalSqftWithWaste: number;
  roofingSquares: number;
  shingleBundles: number;
  underlaymentRolls: number;
}
export function roofSquares(input: RoofSquaresInput): RoofSquaresResult {
  const fp = assertPositive(input.footprintSqft, "footprintSqft");
  const rise = assertNonNegative(input.pitchRisePer12 ?? 6, "pitchRisePer12");
  const waste = assertNonNegative(input.wastePercent ?? 10, "wastePercent");
  const bps = Math.trunc(assertPositive(input.bundlesPerSquare ?? 3, "bundlesPerSquare"));
  const rollSqft = assertPositive(input.underlaymentSqftPerRoll ?? 400, "underlaymentSqftPerRoll");
  const mult = Math.hypot(rise, 12) / 12;
  const slopedSqft = fp * mult;
  const totalSqft = slopedSqft * (1 + waste / 100);
  const squares = totalSqft / 100;
  return {
    pitchMultiplier: roundTo(mult, 4),
    slopedSqft: roundTo(slopedSqft),
    totalSqftWithWaste: roundTo(totalSqft),
    roofingSquares: roundTo(squares, 2),
    shingleBundles: ceilSafe(squares * bps),
    underlaymentRolls: ceilSafe(totalSqft / rollSqft),
  };
}

export interface SidingMaterialsInput {
  wallAreaSqft: number;
  openingsSqft?: number;
  wastePercent?: number;
  panelCoverageSqft?: number;
}
export interface SidingMaterialsResult {
  netSqft: number;
  totalSqftWithWaste: number;
  sidingSquares: number;
  panelsNeeded: number;
}
export function sidingMaterials(input: SidingMaterialsInput): SidingMaterialsResult {
  const wall = assertPositive(input.wallAreaSqft, "wallAreaSqft");
  const openings = assertNonNegative(input.openingsSqft ?? 0, "openingsSqft");
  if (openings >= wall) {
    throw new RangeError("openingsSqft must be less than wallAreaSqft");
  }
  const waste = assertNonNegative(input.wastePercent ?? 10, "wastePercent");
  const panelCov = assertPositive(input.panelCoverageSqft ?? 10, "panelCoverageSqft");
  const netSqft = wall - openings;
  const totalSqft = netSqft * (1 + waste / 100);
  return {
    netSqft: roundTo(netSqft),
    totalSqftWithWaste: roundTo(totalSqft),
    sidingSquares: roundTo(totalSqft / 100, 2),
    panelsNeeded: ceilSafe(totalSqft / panelCov),
  };
}

export interface GutterDownspoutSizingInput {
  roofDrainageSqft: number;
  rainfallInPerHr?: number;
  downspoutCapacitySqft?: number;
}
export interface GutterDownspoutSizingResult {
  roofDrainageSqft: number;
  peakRunoffGpm: number;
  recommendedDownspouts: number;
}
export function gutterDownspoutSizing(input: GutterDownspoutSizingInput): GutterDownspoutSizingResult {
  const area = assertPositive(input.roofDrainageSqft, "roofDrainageSqft");
  const rain = assertPositive(input.rainfallInPerHr ?? 4, "rainfallInPerHr");
  const cap = assertPositive(input.downspoutCapacitySqft ?? 600, "downspoutCapacitySqft");
  const peakGpm = area * rain * 0.01039;
  return {
    roofDrainageSqft: roundTo(area),
    peakRunoffGpm: roundTo(peakGpm, 2),
    recommendedDownspouts: Math.max(1, ceilSafe(area / cap)),
  };
}

// --- Concrete, Masonry & Paving ---

export interface ConcreteSlabInput {
  lengthFt: number;
  widthFt: number;
  thicknessIn?: number;
  wastePercent?: number;
}
export interface ConcreteSlabResult {
  areaSqft: number;
  baseCubicFeet: number;
  totalCubicFeet: number;
  totalCubicYards: number;
  bags60lb: number;
  bags80lb: number;
}
export function concreteSlab(input: ConcreteSlabInput): ConcreteSlabResult {
  const length = assertPositive(input.lengthFt, "lengthFt");
  const width = assertPositive(input.widthFt, "widthFt");
  const thickIn = assertPositive(input.thicknessIn ?? 4, "thicknessIn");
  const waste = assertNonNegative(input.wastePercent ?? 10, "wastePercent");
  const baseCuft = length * width * (thickIn / 12);
  const totalCuft = baseCuft * (1 + waste / 100);
  return {
    areaSqft: roundTo(length * width),
    baseCubicFeet: roundTo(baseCuft),
    totalCubicFeet: roundTo(totalCuft),
    totalCubicYards: roundTo(totalCuft / CUFT_PER_CUYD, 3),
    bags60lb: ceilSafe(totalCuft / 0.45),
    bags80lb: ceilSafe(totalCuft / 0.6),
  };
}

export interface SonotubeConcreteInput {
  diameterIn: number;
  depthIn: number;
  tubeCount?: number;
  wastePercent?: number;
}
export interface SonotubeConcreteResult {
  tubeCount: number;
  cubicFeetPerTube: number;
  totalCubicFeet: number;
  totalCubicYards: number;
  bags80lb: number;
}
export function sonotubeConcrete(input: SonotubeConcreteInput): SonotubeConcreteResult {
  const diamFt = assertPositive(input.diameterIn, "diameterIn") / 12;
  const depthFt = assertPositive(input.depthIn, "depthIn") / 12;
  const count = Math.trunc(assertPositive(input.tubeCount ?? 1, "tubeCount"));
  const waste = assertNonNegative(input.wastePercent ?? 10, "wastePercent");
  const perTubeCuft = Math.PI * (diamFt / 2) ** 2 * depthFt;
  const totalCuft = perTubeCuft * count * (1 + waste / 100);
  return {
    tubeCount: count,
    cubicFeetPerTube: roundTo(perTubeCuft, 3),
    totalCubicFeet: roundTo(totalCuft, 3),
    totalCubicYards: roundTo(totalCuft / CUFT_PER_CUYD, 3),
    bags80lb: ceilSafe(totalCuft / 0.6),
  };
}

export interface AsphaltTonnageInput {
  lengthFt: number;
  widthFt: number;
  compactedDepthIn?: number;
  densityLbPerCuft?: number;
  wastePercent?: number;
}
export interface AsphaltTonnageResult {
  areaSqft: number;
  cubicYards: number;
  estimatedTons: number;
}
export function asphaltTonnage(input: AsphaltTonnageInput): AsphaltTonnageResult {
  const length = assertPositive(input.lengthFt, "lengthFt");
  const width = assertPositive(input.widthFt, "widthFt");
  const depthIn = assertPositive(input.compactedDepthIn ?? 3, "compactedDepthIn");
  const density = assertPositive(input.densityLbPerCuft ?? 145, "densityLbPerCuft");
  const waste = assertNonNegative(input.wastePercent ?? 5, "wastePercent");
  const cuft = length * width * (depthIn / 12) * (1 + waste / 100);
  const tons = (cuft * density) / 2000;
  return {
    areaSqft: roundTo(length * width),
    cubicYards: roundTo(cuft / CUFT_PER_CUYD, 3),
    estimatedTons: roundTo(tons, 2),
  };
}

// --- Decking, Fencing & Carpentry ---

export interface DeckBoardsInput {
  deckLengthFt: number;
  deckWidthFt: number;
  boardWidthIn?: number;
  boardGapIn?: number;
  boardLengthFt?: number;
  wastePercent?: number;
}
export interface DeckBoardsResult {
  deckAreaSqft: number;
  boardRows: number;
  totalLinearFeet: number;
  boardsNeeded: number;
}
export function deckBoards(input: DeckBoardsInput): DeckBoardsResult {
  const dLen = assertPositive(input.deckLengthFt, "deckLengthFt");
  const dWid = assertPositive(input.deckWidthFt, "deckWidthFt");
  const bWid = assertPositive(input.boardWidthIn ?? 5.5, "boardWidthIn");
  const gap = assertNonNegative(input.boardGapIn ?? 0.125, "boardGapIn");
  const bLen = assertPositive(input.boardLengthFt ?? 12, "boardLengthFt");
  const waste = assertNonNegative(input.wastePercent ?? 10, "wastePercent");
  const rows = ceilSafe((dWid * 12) / (bWid + gap));
  const totalLinearFt = rows * dLen * (1 + waste / 100);
  return {
    deckAreaSqft: roundTo(dLen * dWid),
    boardRows: rows,
    totalLinearFeet: roundTo(totalLinearFt),
    boardsNeeded: ceilSafe(totalLinearFt / bLen),
  };
}

export interface RailingBalustersInput {
  railingLengthFt: number;
  balusterWidthIn?: number;
  maxClearSpacingIn?: number;
}
export interface RailingBalustersResult {
  balustersNeeded: number;
  actualClearSpacingIn: number;
  onCenterSpacingIn: number;
}
export function railingBalusters(input: RailingBalustersInput): RailingBalustersResult {
  const runIn = assertPositive(input.railingLengthFt, "railingLengthFt") * 12;
  const bWid = assertPositive(input.balusterWidthIn ?? 1.5, "balusterWidthIn");
  const maxGap = assertPositive(input.maxClearSpacingIn ?? 4, "maxClearSpacingIn");
  const n = Math.max(1, ceilSafe((runIn - maxGap) / (bWid + maxGap)));
  const actualGap = (runIn - n * bWid) / (n + 1);
  return {
    balustersNeeded: n,
    actualClearSpacingIn: roundTo(actualGap, 3),
    onCenterSpacingIn: roundTo(actualGap + bWid, 3),
  };
}

export interface FenceMaterialsInput {
  runLengthFt: number;
  postSpacingFt?: number;
  railsPerSection?: number;
  picketWidthIn?: number;
  picketGapIn?: number;
  concreteBagsPerPost?: number;
  wastePercent?: number;
}
export interface FenceMaterialsResult {
  sections: number;
  postsNeeded: number;
  railsNeeded: number;
  picketsNeeded: number;
  concreteBagsNeeded: number;
}
export function fenceMaterials(input: FenceMaterialsInput): FenceMaterialsResult {
  const run = assertPositive(input.runLengthFt, "runLengthFt");
  const spacing = assertPositive(input.postSpacingFt ?? 8, "postSpacingFt");
  const rails = Math.trunc(assertPositive(input.railsPerSection ?? 3, "railsPerSection"));
  const pWid = assertPositive(input.picketWidthIn ?? 5.5, "picketWidthIn");
  const pGap = assertNonNegative(input.picketGapIn ?? 0.25, "picketGapIn");
  const bagsPost = Math.trunc(assertNonNegative(input.concreteBagsPerPost ?? 2, "concreteBagsPerPost"));
  const waste = assertNonNegative(input.wastePercent ?? 10, "wastePercent");
  const sections = ceilSafe(run / spacing);
  const posts = sections + 1;
  const basePickets = ceilSafe((run * 12) / (pWid + pGap));
  const totalPickets = ceilSafe(basePickets * (1 + waste / 100));
  return {
    sections,
    postsNeeded: posts,
    railsNeeded: sections * rails,
    picketsNeeded: totalPickets,
    concreteBagsNeeded: posts * bagsPost,
  };
}

export interface BoardFeetInput {
  thicknessIn: number;
  widthIn: number;
  lengthFt: number;
  quantity?: number;
}
export interface BoardFeetResult {
  boardFeetPerPiece: number;
  totalBoardFeet: number;
  quantity: number;
}
export function boardFeet(input: BoardFeetInput): BoardFeetResult {
  const t = assertPositive(input.thicknessIn, "thicknessIn");
  const w = assertPositive(input.widthIn, "widthIn");
  const l = assertPositive(input.lengthFt, "lengthFt");
  const qty = Math.trunc(assertPositive(input.quantity ?? 1, "quantity"));
  const perPiece = (t * w * l) / 12;
  return {
    boardFeetPerPiece: roundTo(perPiece, 3),
    totalBoardFeet: roundTo(perPiece * qty, 3),
    quantity: qty,
  };
}

export interface StairGeometryInput {
  totalRiseIn: number;
  targetRiserIn?: number;
  treadDepthIn?: number;
}
export interface StairGeometryResult {
  riserCount: number;
  actualRiserIn: number;
  treadCount: number;
  treadDepthIn: number;
  totalRunIn: number;
  stringerLengthIn: number;
}
export function stairGeometry(input: StairGeometryInput): StairGeometryResult {
  const rise = assertPositive(input.totalRiseIn, "totalRiseIn");
  const target = assertPositive(input.targetRiserIn ?? 7.25, "targetRiserIn");
  const tread = assertPositive(input.treadDepthIn ?? 10.5, "treadDepthIn");
  const risers = Math.max(1, Math.round(rise / target));
  const actualRiser = rise / risers;
  const treads = Math.max(0, risers - 1);
  const totalRun = treads * tread;
  const stringerLen = Math.hypot(rise, totalRun);
  return {
    riserCount: risers,
    actualRiserIn: roundTo(actualRiser, 3),
    treadCount: treads,
    treadDepthIn: roundTo(tread, 2),
    totalRunIn: roundTo(totalRun, 2),
    stringerLengthIn: roundTo(stringerLen, 2),
  };
}

export interface WheelchairRampSlopeInput {
  riseIn: number;
  slopeRatioDenominator?: number;
  maxSingleRunFt?: number;
}
export interface WheelchairRampSlopeResult {
  slopeRatio: string;
  runInches: number;
  runFeet: number;
  angleDegrees: number;
  intermediateLandings: number;
}
export function wheelchairRampSlope(input: WheelchairRampSlopeInput): WheelchairRampSlopeResult {
  const rise = assertPositive(input.riseIn, "riseIn");
  const denom = assertPositive(input.slopeRatioDenominator ?? 12, "slopeRatioDenominator");
  const maxRun = assertPositive(input.maxSingleRunFt ?? 30, "maxSingleRunFt");
  const runIn = rise * denom;
  const runFt = runIn / 12;
  const angle = (Math.atan2(1, denom) * 180) / Math.PI;
  const landings = Math.max(0, ceilSafe(runFt / maxRun) - 1);
  return {
    slopeRatio: `1:${roundTo(denom, 1)}`,
    runInches: roundTo(runIn, 2),
    runFeet: roundTo(runFt, 2),
    angleDegrees: roundTo(angle, 2),
    intermediateLandings: landings,
  };
}

// --- Interior Finishes, Insulation & Flooring ---

export interface PaintCoverageInput {
  wallAreaSqft: number;
  coats?: number;
  coverageSqftPerGallon?: number;
  openingsSqft?: number;
}
export interface PaintCoverageResult {
  netAreaSqft: number;
  totalCoatAreaSqft: number;
  exactGallons: number;
  gallonsToBuy: number;
  quartsEquivalent: number;
}
export function paintCoverage(input: PaintCoverageInput): PaintCoverageResult {
  const wall = assertPositive(input.wallAreaSqft, "wallAreaSqft");
  const openings = assertNonNegative(input.openingsSqft ?? 0, "openingsSqft");
  if (openings >= wall) {
    throw new RangeError("openingsSqft must be less than wallAreaSqft");
  }
  const coats = Math.trunc(assertPositive(input.coats ?? 2, "coats"));
  const cov = assertPositive(input.coverageSqftPerGallon ?? 350, "coverageSqftPerGallon");
  const net = wall - openings;
  const totalArea = net * coats;
  const exactGal = totalArea / cov;
  return {
    netAreaSqft: roundTo(net),
    totalCoatAreaSqft: roundTo(totalArea),
    exactGallons: roundTo(exactGal, 2),
    gallonsToBuy: ceilSafe(exactGal),
    quartsEquivalent: ceilSafe(exactGal * 4),
  };
}

export interface DrywallSheetsInput {
  surfaceAreaSqft: number;
  sheetLengthFt?: number;
  sheetWidthFt?: number;
  wastePercent?: number;
}
export interface DrywallSheetsResult {
  totalAreaSqft: number;
  sheetAreaSqft: number;
  sheetsNeeded: number;
  jointTapeFeet: number;
  screwsEstimated: number;
}
export function drywallSheets(input: DrywallSheetsInput): DrywallSheetsResult {
  const area = assertPositive(input.surfaceAreaSqft, "surfaceAreaSqft");
  const sLen = assertPositive(input.sheetLengthFt ?? 8, "sheetLengthFt");
  const sWid = assertPositive(input.sheetWidthFt ?? 4, "sheetWidthFt");
  const waste = assertNonNegative(input.wastePercent ?? 10, "wastePercent");
  const sheetSqft = sLen * sWid;
  const totalArea = area * (1 + waste / 100);
  const sheets = ceilSafe(totalArea / sheetSqft);
  return {
    totalAreaSqft: roundTo(totalArea),
    sheetAreaSqft: roundTo(sheetSqft),
    sheetsNeeded: sheets,
    jointTapeFeet: ceilSafe(sheets * (sLen + sWid)),
    screwsEstimated: sheets * 32,
  };
}

export interface TileAndMortarInput {
  areaSqft: number;
  tileLengthIn?: number;
  tileWidthIn?: number;
  wastePercent?: number;
  mortarSqftPer50lbBag?: number;
  groutSqftPer10lbBag?: number;
}
export interface TileAndMortarResult {
  totalAreaSqft: number;
  tilesNeeded: number;
  thinset50lbBags: number;
  grout10lbBags: number;
}
export function tileAndMortar(input: TileAndMortarInput): TileAndMortarResult {
  const area = assertPositive(input.areaSqft, "areaSqft");
  const tLen = assertPositive(input.tileLengthIn ?? 12, "tileLengthIn");
  const tWid = assertPositive(input.tileWidthIn ?? 12, "tileWidthIn");
  const waste = assertNonNegative(input.wastePercent ?? 10, "wastePercent");
  const mCov = assertPositive(input.mortarSqftPer50lbBag ?? 80, "mortarSqftPer50lbBag");
  const gCov = assertPositive(input.groutSqftPer10lbBag ?? 100, "groutSqftPer10lbBag");
  const tileSqft = (tLen * tWid) / 144;
  const totalArea = area * (1 + waste / 100);
  return {
    totalAreaSqft: roundTo(totalArea),
    tilesNeeded: ceilSafe(totalArea / tileSqft),
    thinset50lbBags: ceilSafe(totalArea / mCov),
    grout10lbBags: ceilSafe(totalArea / gCov),
  };
}

export interface BacksplashTileInput {
  widthIn: number;
  heightIn: number;
  tileLengthIn?: number;
  tileWidthIn?: number;
  wastePercent?: number;
}
export interface BacksplashTileResult {
  netAreaSqft: number;
  totalAreaSqft: number;
  tilesNeeded: number;
}
export function backsplashTile(input: BacksplashTileInput): BacksplashTileResult {
  const w = assertPositive(input.widthIn, "widthIn");
  const h = assertPositive(input.heightIn, "heightIn");
  const tl = assertPositive(input.tileLengthIn ?? 6, "tileLengthIn");
  const tw = assertPositive(input.tileWidthIn ?? 3, "tileWidthIn");
  const waste = assertNonNegative(input.wastePercent ?? 15, "wastePercent");
  const areaSqft = (w * h) / 144;
  const totalSqft = areaSqft * (1 + waste / 100);
  const tileSqft = (tl * tw) / 144;
  return {
    netAreaSqft: roundTo(areaSqft),
    totalAreaSqft: roundTo(totalSqft),
    tilesNeeded: ceilSafe(totalSqft / tileSqft),
  };
}

export interface HardwoodFlooringInput {
  lengthFt: number;
  widthFt: number;
  sqftPerBox?: number;
  wastePercent?: number;
}
export interface HardwoodFlooringResult {
  netAreaSqft: number;
  totalAreaSqft: number;
  boxesNeeded: number;
}
export function hardwoodFlooring(input: HardwoodFlooringInput): HardwoodFlooringResult {
  const l = assertPositive(input.lengthFt, "lengthFt");
  const w = assertPositive(input.widthFt, "widthFt");
  const box = assertPositive(input.sqftPerBox ?? 20, "sqftPerBox");
  const waste = assertNonNegative(input.wastePercent ?? 10, "wastePercent");
  const net = l * w;
  const total = net * (1 + waste / 100);
  return {
    netAreaSqft: roundTo(net),
    totalAreaSqft: roundTo(total),
    boxesNeeded: ceilSafe(total / box),
  };
}

export interface CarpetAreaInput {
  lengthFt: number;
  widthFt: number;
  rollWidthFt?: number;
  wastePercent?: number;
}
export interface CarpetAreaResult {
  totalSqft: number;
  totalSqyd: number;
  linearFeetOfRoll: number;
}
export function carpetArea(input: CarpetAreaInput): CarpetAreaResult {
  const l = assertPositive(input.lengthFt, "lengthFt");
  const w = assertPositive(input.widthFt, "widthFt");
  const rollW = assertPositive(input.rollWidthFt ?? 12, "rollWidthFt");
  const waste = assertNonNegative(input.wastePercent ?? 10, "wastePercent");
  const totalSqft = l * w * (1 + waste / 100);
  return {
    totalSqft: roundTo(totalSqft),
    totalSqyd: roundTo(totalSqft / 9, 2),
    linearFeetOfRoll: roundTo(totalSqft / rollW, 2),
  };
}

export interface AtticInsulationInput {
  atticAreaSqft: number;
  targetRValue?: number;
  existingRValue?: number;
  rPerInch?: number;
  bagCoverageSqftAtRAdded?: number;
}
export interface AtticInsulationResult {
  addedRValue: number;
  addedDepthIn: number;
  bagsNeeded: number;
}
export function atticInsulation(input: AtticInsulationInput): AtticInsulationResult {
  const area = assertPositive(input.atticAreaSqft, "atticAreaSqft");
  const target = assertPositive(input.targetRValue ?? 49, "targetRValue");
  const existing = assertNonNegative(input.existingRValue ?? 0, "existingRValue");
  const rpi = assertPositive(input.rPerInch ?? 3.5, "rPerInch");
  const bagCov = assertPositive(input.bagCoverageSqftAtRAdded ?? 40, "bagCoverageSqftAtRAdded");
  const addedR = Math.max(0, target - existing);
  const addedIn = addedR / rpi;
  const bags = addedR === 0 ? 0 : ceilSafe(area / bagCov);
  return {
    addedRValue: roundTo(addedR, 1),
    addedDepthIn: roundTo(addedIn, 2),
    bagsNeeded: bags,
  };
}

// --- HVAC, Ventilation, Plumbing & Electrical Sizing ---

export interface BtuHvacSizingInput {
  conditionedSqft: number;
  ceilingHeightFt?: number;
  btuPerSqft?: number;
}
export interface BtuHvacSizingResult {
  estimatedBtuPerHr: number;
  estimatedTons: number;
  nominalHalfTonStep: number;
}
export function btuHvacSizing(input: BtuHvacSizingInput): BtuHvacSizingResult {
  const area = assertPositive(input.conditionedSqft, "conditionedSqft");
  const height = assertPositive(input.ceilingHeightFt ?? 8, "ceilingHeightFt");
  const factor = assertPositive(input.btuPerSqft ?? 25, "btuPerSqft");
  const btu = area * factor * (height / 8);
  const tons = btu / 12000;
  return {
    estimatedBtuPerHr: Math.round(btu),
    estimatedTons: roundTo(tons, 2),
    nominalHalfTonStep: roundTo(ceilSafe(tons * 2) / 2, 1),
  };
}

export interface CfmAirflowInput {
  lengthFt: number;
  widthFt: number;
  heightFt?: number;
  airChangesPerHour?: number;
}
export interface CfmAirflowResult {
  roomVolumeCuft: number;
  requiredCfm: number;
}
export function cfmAirflow(input: CfmAirflowInput): CfmAirflowResult {
  const l = assertPositive(input.lengthFt, "lengthFt");
  const w = assertPositive(input.widthFt, "widthFt");
  const h = assertPositive(input.heightFt ?? 8, "heightFt");
  const ach = assertPositive(input.airChangesPerHour ?? 6, "airChangesPerHour");
  const volume = l * w * h;
  const cfm = (volume * ach) / 60;
  return {
    roomVolumeCuft: roundTo(volume),
    requiredCfm: roundTo(cfm, 1),
  };
}

export interface BathroomExhaustFanInput {
  areaSqft: number;
  ceilingHeightFt?: number;
}
export interface BathroomExhaustFanResult {
  cfmByArea: number;
  cfmBy8Ach: number;
  recommendedMinCfm: number;
}
export function bathroomExhaustFan(input: BathroomExhaustFanInput): BathroomExhaustFanResult {
  const area = assertPositive(input.areaSqft, "areaSqft");
  const height = assertPositive(input.ceilingHeightFt ?? 8, "ceilingHeightFt");
  const byArea = area;
  const byAch = (area * height * 8) / 60;
  const rec = Math.max(50, byArea, byAch);
  return {
    cfmByArea: roundTo(byArea, 1),
    cfmBy8Ach: roundTo(byAch, 1),
    recommendedMinCfm: ceilSafe(rec),
  };
}

export type DampnessLevel = "mild" | "moderate" | "very_damp" | "wet";
export interface DehumidifierSizingInput {
  areaSqft: number;
  dampness?: DampnessLevel;
}
export interface DehumidifierSizingResult {
  areaSqft: number;
  dampness: DampnessLevel;
  recommendedPintsPerDay: number;
}
const DAMPNESS_FACTORS: Record<DampnessLevel, number> = {
  mild: 0.025,
  moderate: 0.035,
  very_damp: 0.05,
  wet: 0.065,
};
export function dehumidifierSizing(input: DehumidifierSizingInput): DehumidifierSizingResult {
  const area = assertPositive(input.areaSqft, "areaSqft");
  const key = (input.dampness ?? "moderate").trim().toLowerCase() as DampnessLevel;
  const factor = DAMPNESS_FACTORS[key];
  if (factor === undefined) {
    throw new RangeError(`dampness must be one of ${Object.keys(DAMPNESS_FACTORS).sort().join(", ")}`);
  }
  const pints = Math.max(20, area * factor);
  return {
    areaSqft: roundTo(area),
    dampness: key,
    recommendedPintsPerDay: ceilSafe(pints),
  };
}

export interface WaterHeaterSizingInput {
  occupants: number;
  simultaneousShowers?: number;
  simultaneousFaucets?: number;
  showerGpm?: number;
  faucetGpm?: number;
}
export interface WaterHeaterSizingResult {
  occupants: number;
  peakDemandGpm: number;
  recommendedTankFhrGallons: number;
}
export function waterHeaterSizing(input: WaterHeaterSizingInput): WaterHeaterSizingResult {
  const occ = Math.trunc(assertPositive(input.occupants, "occupants"));
  const showers = Math.trunc(assertNonNegative(input.simultaneousShowers ?? 2, "simultaneousShowers"));
  const faucets = Math.trunc(assertNonNegative(input.simultaneousFaucets ?? 1, "simultaneousFaucets"));
  const sGpm = assertPositive(input.showerGpm ?? 2, "showerGpm");
  const fGpm = assertPositive(input.faucetGpm ?? 1, "faucetGpm");
  const peakGpm = showers * sGpm + faucets * fGpm;
  const fhrGal = Math.max(40, 20 + occ * 12 + showers * 10);
  return {
    occupants: occ,
    peakDemandGpm: roundTo(peakGpm, 2),
    recommendedTankFhrGallons: fhrGal,
  };
}

export interface ElectricalPanelLoadInput {
  conditionedSqft: number;
  smallApplianceCircuits?: number;
  laundryCircuits?: number;
  fixedAppliancesVa?: number;
  voltage?: number;
}
export interface ElectricalPanelLoadResult {
  generalConnectedVa: number;
  generalDemandVa: number;
  totalDemandVa: number;
  estimatedAmps: number;
}
export function electricalPanelLoad(input: ElectricalPanelLoadInput): ElectricalPanelLoadResult {
  const area = assertPositive(input.conditionedSqft, "conditionedSqft");
  const sa = Math.trunc(assertNonNegative(input.smallApplianceCircuits ?? 2, "smallApplianceCircuits"));
  const laundry = Math.trunc(assertNonNegative(input.laundryCircuits ?? 1, "laundryCircuits"));
  const fixed = assertNonNegative(input.fixedAppliancesVa ?? 0, "fixedAppliancesVa");
  const volts = assertPositive(input.voltage ?? 240, "voltage");
  const generalVa = area * 3 + sa * 1500 + laundry * 1500;
  const demandGeneral = Math.min(3000, generalVa) + Math.max(0, generalVa - 3000) * 0.35;
  const totalDemandVa = demandGeneral + fixed;
  const amps = totalDemandVa / volts;
  return {
    generalConnectedVa: Math.round(generalVa),
    generalDemandVa: Math.round(demandGeneral),
    totalDemandVa: Math.round(totalDemandVa),
    estimatedAmps: roundTo(amps, 1),
  };
}

export interface SolarBatterySizingInput {
  dailyLoadKwh: number;
  backupDays?: number;
  depthOfDischarge?: number;
  roundTripEfficiency?: number;
}
export interface SolarBatterySizingResult {
  usableKwhRequired: number;
  nominalBatteryKwh: number;
}
export function solarBatterySizing(input: SolarBatterySizingInput): SolarBatterySizingResult {
  const load = assertPositive(input.dailyLoadKwh, "dailyLoadKwh");
  const days = assertPositive(input.backupDays ?? 1, "backupDays");
  const dod = assertPositive(input.depthOfDischarge ?? 0.85, "depthOfDischarge");
  const eff = assertPositive(input.roundTripEfficiency ?? 0.9, "roundTripEfficiency");
  if (dod > 1 || eff > 1) {
    throw new RangeError("depthOfDischarge and roundTripEfficiency must be <= 1.0");
  }
  const usable = load * days;
  const nominal = usable / (dod * eff);
  return {
    usableKwhRequired: roundTo(usable, 2),
    nominalBatteryKwh: roundTo(nominal, 2),
  };
}

// --- Landscaping, Grading & Pool ---

export interface MulchVolumeInput {
  areaSqft: number;
  depthIn?: number;
  bagCuft?: number;
}
export interface MulchVolumeResult {
  cubicFeet: number;
  cubicYards: number;
  bagsNeeded: number;
}
export function mulchVolume(input: MulchVolumeInput): MulchVolumeResult {
  const area = assertPositive(input.areaSqft, "areaSqft");
  const depth = assertPositive(input.depthIn ?? 3, "depthIn");
  const bag = assertPositive(input.bagCuft ?? 2, "bagCuft");
  const cuft = area * (depth / 12);
  return {
    cubicFeet: roundTo(cuft, 2),
    cubicYards: roundTo(cuft / CUFT_PER_CUYD, 3),
    bagsNeeded: ceilSafe(cuft / bag),
  };
}

export interface GravelVolumeInput {
  lengthFt: number;
  widthFt: number;
  depthIn?: number;
  tonsPerCubicYard?: number;
  wastePercent?: number;
}
export interface GravelVolumeResult {
  areaSqft: number;
  cubicYards: number;
  estimatedTons: number;
}
export function gravelVolume(input: GravelVolumeInput): GravelVolumeResult {
  const l = assertPositive(input.lengthFt, "lengthFt");
  const w = assertPositive(input.widthFt, "widthFt");
  const d = assertPositive(input.depthIn ?? 4, "depthIn");
  const tpy = assertPositive(input.tonsPerCubicYard ?? 1.4, "tonsPerCubicYard");
  const waste = assertNonNegative(input.wastePercent ?? 10, "wastePercent");
  const cuyd = ((l * w * (d / 12)) / CUFT_PER_CUYD) * (1 + waste / 100);
  return {
    areaSqft: roundTo(l * w),
    cubicYards: roundTo(cuyd, 3),
    estimatedTons: roundTo(cuyd * tpy, 2),
  };
}

export interface ArtificialTurfAreaInput {
  lengthFt: number;
  widthFt: number;
  rollWidthFt?: number;
  infillLbsPerSqft?: number;
  wastePercent?: number;
}
export interface ArtificialTurfAreaResult {
  netAreaSqft: number;
  totalAreaSqft: number;
  rollLinearFeet: number;
  infillPounds: number;
}
export function artificialTurfArea(input: ArtificialTurfAreaInput): ArtificialTurfAreaResult {
  const l = assertPositive(input.lengthFt, "lengthFt");
  const w = assertPositive(input.widthFt, "widthFt");
  const rw = assertPositive(input.rollWidthFt ?? 15, "rollWidthFt");
  const infill = assertNonNegative(input.infillLbsPerSqft ?? 1.5, "infillLbsPerSqft");
  const waste = assertNonNegative(input.wastePercent ?? 10, "wastePercent");
  const net = l * w;
  const total = net * (1 + waste / 100);
  return {
    netAreaSqft: roundTo(net),
    totalAreaSqft: roundTo(total),
    rollLinearFeet: roundTo(total / rw, 2),
    infillPounds: roundTo(net * infill, 1),
  };
}

export interface GrassSeedInput {
  areaSqft: number;
  lbsPer1000Sqft?: number;
}
export interface GrassSeedResult {
  areaSqft: number;
  seedPounds: number;
}
export function grassSeed(input: GrassSeedInput): GrassSeedResult {
  const area = assertPositive(input.areaSqft, "areaSqft");
  const rate = assertPositive(input.lbsPer1000Sqft ?? 5, "lbsPer1000Sqft");
  return {
    areaSqft: roundTo(area),
    seedPounds: roundTo((area / 1000) * rate, 2),
  };
}

export interface PoolPumpSizingInput {
  poolGallons: number;
  turnoverHours?: number;
}
export interface PoolPumpSizingResult {
  poolGallons: number;
  turnoverHours: number;
  requiredGpm: number;
}
export function poolPumpSizing(input: PoolPumpSizingInput): PoolPumpSizingResult {
  const gal = assertPositive(input.poolGallons, "poolGallons");
  const hrs = assertPositive(input.turnoverHours ?? 8, "turnoverHours");
  const gpm = gal / (hrs * 60);
  return {
    poolGallons: roundTo(gal, 1),
    turnoverHours: roundTo(hrs, 2),
    requiredGpm: roundTo(gpm, 2),
  };
}

// --- Universal Geometry & Volume ---

export interface SquareFootageInput {
  lengthFt: number;
  widthFt: number;
}
export interface SquareFootageResult {
  squareFeet: number;
  squareYards: number;
  squareMeters: number;
  acres: number;
}
export function squareFootage(input: SquareFootageInput): SquareFootageResult {
  const l = assertPositive(input.lengthFt, "lengthFt");
  const w = assertPositive(input.widthFt, "widthFt");
  const sqft = l * w;
  return {
    squareFeet: roundTo(sqft, 2),
    squareYards: roundTo(sqft / 9, 3),
    squareMeters: roundTo(sqft / SQFT_PER_SQM, 3),
    acres: roundTo(sqft / SQFT_PER_ACRE, 5),
  };
}

export interface CubicYardsInput {
  lengthFt: number;
  widthFt: number;
  depthFt: number;
}
export interface CubicYardsResult {
  cubicFeet: number;
  cubicYards: number;
  cubicMeters: number;
}
export function cubicYards(input: CubicYardsInput): CubicYardsResult {
  const l = assertPositive(input.lengthFt, "lengthFt");
  const w = assertPositive(input.widthFt, "widthFt");
  const d = assertPositive(input.depthFt, "depthFt");
  const cuft = l * w * d;
  return {
    cubicFeet: roundTo(cuft, 3),
    cubicYards: roundTo(cuft / CUFT_PER_CUYD, 3),
    cubicMeters: roundTo(cuft / CUFT_PER_CUM, 3),
  };
}

export interface PipeVolumeInput {
  innerDiameterIn: number;
  lengthFt: number;
}
export interface PipeVolumeResult {
  cubicFeet: number;
  usGallons: number;
  liters: number;
}
export function pipeVolume(input: PipeVolumeInput): PipeVolumeResult {
  const dFt = assertPositive(input.innerDiameterIn, "innerDiameterIn") / 12;
  const l = assertPositive(input.lengthFt, "lengthFt");
  const cuft = Math.PI * (dFt / 2) ** 2 * l;
  const gal = cuft * GAL_PER_CUFT;
  return {
    cubicFeet: roundTo(cuft, 4),
    usGallons: roundTo(gal, 3),
    liters: roundTo(gal * LITERS_PER_GAL, 3),
  };
}

export interface TankVolumeCylinderInput {
  diameterFt: number;
  heightFt: number;
}
export interface TankVolumeCylinderResult {
  cubicFeet: number;
  usGallons: number;
  liters: number;
}
export function tankVolumeCylinder(input: TankVolumeCylinderInput): TankVolumeCylinderResult {
  const d = assertPositive(input.diameterFt, "diameterFt");
  const h = assertPositive(input.heightFt, "heightFt");
  const cuft = Math.PI * (d / 2) ** 2 * h;
  const gal = cuft * GAL_PER_CUFT;
  return {
    cubicFeet: roundTo(cuft, 2),
    usGallons: roundTo(gal, 2),
    liters: roundTo(gal * LITERS_PER_GAL, 2),
  };
}

// --- Typed Registry & Metadata ---

export type CalculatorCategory =
  | "Roofing & Exterior"
  | "Concrete, Masonry & Paving"
  | "Decking, Fencing & Carpentry"
  | "Interior, Insulation & Flooring"
  | "HVAC, Plumbing & Electrical"
  | "Landscaping & Pool"
  | "Universal Geometry & Volume";

export interface CalculatorFieldMeta {
  key: string;
  label: string;
  type: "number" | "select";
  defaultValue: number | string;
  options?: readonly string[];
  step?: number;
  min?: number;
}

export interface CalculatorEntry<TInput = Record<string, unknown>, TResult = Record<string, unknown>> {
  slug: string;
  functionName: string;
  title: string;
  category: CalculatorCategory;
  description: string;
  webUrl: string;
  fields: readonly CalculatorFieldMeta[];
  fn: (input: TInput) => TResult;
}

export const CALCULATOR_REGISTRY: Record<string, CalculatorEntry<any, any>> = {
  "roof-pitch": {
    slug: "roof-pitch",
    functionName: "roofPitch",
    title: "Roof Pitch & Multiplier",
    category: "Roofing & Exterior",
    description: "Compute pitch ratio (x/12), angle in degrees, slope percentage, and rafter multiplier.",
    webUrl: "https://instabids.ai/us/calculators/roof-pitch",
    fields: [
      { key: "riseIn", label: "Rise (in)", type: "number", defaultValue: 6, min: 0, step: 0.5 },
      { key: "runIn", label: "Run (in)", type: "number", defaultValue: 12, min: 0.1, step: 0.5 },
    ],
    fn: roofPitch,
  },
  "roof-squares": {
    slug: "roof-squares",
    functionName: "roofSquares",
    title: "Roofing Squares & Bundles",
    category: "Roofing & Exterior",
    description: "Compute sloped roof area, roofing squares (100 sq ft), shingle bundles, and underlayment rolls.",
    webUrl: "https://instabids.ai/us/calculators/roof-squares",
    fields: [
      { key: "footprintSqft", label: "Footprint Area (sq ft)", type: "number", defaultValue: 2000, min: 1 },
      { key: "pitchRisePer12", label: "Pitch Rise per 12", type: "number", defaultValue: 6, min: 0, step: 0.5 },
      { key: "wastePercent", label: "Waste (%)", type: "number", defaultValue: 10, min: 0 },
      { key: "bundlesPerSquare", label: "Bundles per Square", type: "number", defaultValue: 3, min: 1 },
      { key: "underlaymentSqftPerRoll", label: "Underlayment Roll (sq ft)", type: "number", defaultValue: 400, min: 1 },
    ],
    fn: roofSquares,
  },
  "siding-materials": {
    slug: "siding-materials",
    functionName: "sidingMaterials",
    title: "Siding Squares & Panels",
    category: "Roofing & Exterior",
    description: "Compute net exterior wall area, siding squares, and panel count.",
    webUrl: "https://instabids.ai/us/calculators/siding-materials",
    fields: [
      { key: "wallAreaSqft", label: "Gross Wall Area (sq ft)", type: "number", defaultValue: 1800, min: 1 },
      { key: "openingsSqft", label: "Doors & Windows (sq ft)", type: "number", defaultValue: 200, min: 0 },
      { key: "wastePercent", label: "Waste (%)", type: "number", defaultValue: 10, min: 0 },
      { key: "panelCoverageSqft", label: "Panel Coverage (sq ft)", type: "number", defaultValue: 10, min: 0.1 },
    ],
    fn: sidingMaterials,
  },
  "gutter-downspout-sizing": {
    slug: "gutter-downspout-sizing",
    functionName: "gutterDownspoutSizing",
    title: "Gutter & Downspout Sizing",
    category: "Roofing & Exterior",
    description: "Compute peak roof runoff flow rate (GPM) and recommended downspout count.",
    webUrl: "https://instabids.ai/us/calculators/gutter-guards",
    fields: [
      { key: "roofDrainageSqft", label: "Roof Drainage Area (sq ft)", type: "number", defaultValue: 1500, min: 1 },
      { key: "rainfallInPerHr", label: "Peak Rainfall (in/hr)", type: "number", defaultValue: 4, min: 0.1, step: 0.5 },
      { key: "downspoutCapacitySqft", label: "Downspout Capacity (sq ft)", type: "number", defaultValue: 600, min: 1 },
    ],
    fn: gutterDownspoutSizing,
  },
  concrete: {
    slug: "concrete",
    functionName: "concreteSlab",
    title: "Concrete Slab Volume & Bags",
    category: "Concrete, Masonry & Paving",
    description: "Compute slab area, cubic feet, cubic yards, and 60 lb / 80 lb premix bag counts.",
    webUrl: "https://instabids.ai/us/calculators/concrete",
    fields: [
      { key: "lengthFt", label: "Length (ft)", type: "number", defaultValue: 20, min: 0.1 },
      { key: "widthFt", label: "Width (ft)", type: "number", defaultValue: 10, min: 0.1 },
      { key: "thicknessIn", label: "Thickness (in)", type: "number", defaultValue: 4, min: 0.5, step: 0.5 },
      { key: "wastePercent", label: "Waste (%)", type: "number", defaultValue: 10, min: 0 },
    ],
    fn: concreteSlab,
  },
  "sonotube-concrete": {
    slug: "sonotube-concrete",
    functionName: "sonotubeConcrete",
    title: "Sonotube Footing Concrete",
    category: "Concrete, Masonry & Paving",
    description: "Compute cylindrical footing tube volume and 80 lb concrete bag counts.",
    webUrl: "https://instabids.ai/us/calculators/sonotube-concrete",
    fields: [
      { key: "diameterIn", label: "Tube Diameter (in)", type: "number", defaultValue: 12, min: 1 },
      { key: "depthIn", label: "Tube Depth (in)", type: "number", defaultValue: 48, min: 1 },
      { key: "tubeCount", label: "Number of Tubes", type: "number", defaultValue: 6, min: 1 },
      { key: "wastePercent", label: "Waste (%)", type: "number", defaultValue: 10, min: 0 },
    ],
    fn: sonotubeConcrete,
  },
  asphalt: {
    slug: "asphalt",
    functionName: "asphaltTonnage",
    title: "Asphalt Driveway Tonnage",
    category: "Concrete, Masonry & Paving",
    description: "Compute compacted hot-mix asphalt cubic yards and short tons.",
    webUrl: "https://instabids.ai/us/calculators/asphalt",
    fields: [
      { key: "lengthFt", label: "Length (ft)", type: "number", defaultValue: 40, min: 0.1 },
      { key: "widthFt", label: "Width (ft)", type: "number", defaultValue: 12, min: 0.1 },
      { key: "compactedDepthIn", label: "Compacted Depth (in)", type: "number", defaultValue: 3, min: 0.5, step: 0.5 },
      { key: "densityLbPerCuft", label: "Density (lb/cu ft)", type: "number", defaultValue: 145, min: 1 },
      { key: "wastePercent", label: "Waste (%)", type: "number", defaultValue: 5, min: 0 },
    ],
    fn: asphaltTonnage,
  },
  "deck-boards": {
    slug: "deck-boards",
    functionName: "deckBoards",
    title: "Deck Boards & Linear Feet",
    category: "Decking, Fencing & Carpentry",
    description: "Compute deck board rows, linear feet, and stock board counts.",
    webUrl: "https://instabids.ai/us/calculators/deck-boards",
    fields: [
      { key: "deckLengthFt", label: "Deck Length (ft)", type: "number", defaultValue: 16, min: 0.1 },
      { key: "deckWidthFt", label: "Deck Width (ft)", type: "number", defaultValue: 12, min: 0.1 },
      { key: "boardWidthIn", label: "Board Width (in)", type: "number", defaultValue: 5.5, min: 0.5, step: 0.25 },
      { key: "boardGapIn", label: "Board Gap (in)", type: "number", defaultValue: 0.125, min: 0, step: 0.0625 },
      { key: "boardLengthFt", label: "Stock Board Length (ft)", type: "number", defaultValue: 12, min: 1 },
      { key: "wastePercent", label: "Waste (%)", type: "number", defaultValue: 10, min: 0 },
    ],
    fn: deckBoards,
  },
  "railing-baluster": {
    slug: "railing-baluster",
    functionName: "railingBalusters",
    title: "Railing Baluster Spacing",
    category: "Decking, Fencing & Carpentry",
    description: "Compute baluster count, clear spacing, and on-center spacing under a maximum opening.",
    webUrl: "https://instabids.ai/us/calculators/railing-baluster",
    fields: [
      { key: "railingLengthFt", label: "Railing Span (ft)", type: "number", defaultValue: 10, min: 0.1 },
      { key: "balusterWidthIn", label: "Baluster Width (in)", type: "number", defaultValue: 1.5, min: 0.25, step: 0.25 },
      { key: "maxClearSpacingIn", label: "Max Clear Spacing (in)", type: "number", defaultValue: 4, min: 0.5, step: 0.25 },
    ],
    fn: railingBalusters,
  },
  "fence-materials": {
    slug: "fence-materials",
    functionName: "fenceMaterials",
    title: "Fence Posts, Rails & Pickets",
    category: "Decking, Fencing & Carpentry",
    description: "Compute fence sections, posts, horizontal rails, pickets, and footing concrete bags.",
    webUrl: "https://instabids.ai/us/calculators/fence-materials",
    fields: [
      { key: "runLengthFt", label: "Fence Run (ft)", type: "number", defaultValue: 120, min: 1 },
      { key: "postSpacingFt", label: "Post Spacing (ft)", type: "number", defaultValue: 8, min: 1 },
      { key: "railsPerSection", label: "Rails per Section", type: "number", defaultValue: 3, min: 1 },
      { key: "picketWidthIn", label: "Picket Width (in)", type: "number", defaultValue: 5.5, min: 0.5, step: 0.25 },
      { key: "picketGapIn", label: "Picket Gap (in)", type: "number", defaultValue: 0.25, min: 0, step: 0.125 },
      { key: "concreteBagsPerPost", label: "Concrete Bags / Post", type: "number", defaultValue: 2, min: 0 },
      { key: "wastePercent", label: "Waste (%)", type: "number", defaultValue: 10, min: 0 },
    ],
    fn: fenceMaterials,
  },
  "board-foot": {
    slug: "board-foot",
    functionName: "boardFeet",
    title: "Lumber Board Feet",
    category: "Decking, Fencing & Carpentry",
    description: "Compute board feet per piece and total lumber volume.",
    webUrl: "https://instabids.ai/us/calculators/board-foot",
    fields: [
      { key: "thicknessIn", label: "Thickness (in)", type: "number", defaultValue: 2, min: 0.25, step: 0.25 },
      { key: "widthIn", label: "Width (in)", type: "number", defaultValue: 6, min: 0.25, step: 0.25 },
      { key: "lengthFt", label: "Length (ft)", type: "number", defaultValue: 12, min: 0.5, step: 0.5 },
      { key: "quantity", label: "Quantity", type: "number", defaultValue: 10, min: 1 },
    ],
    fn: boardFeet,
  },
  "stair-geometry": {
    slug: "stair-geometry",
    functionName: "stairGeometry",
    title: "Stair Stringer Geometry",
    category: "Decking, Fencing & Carpentry",
    description: "Compute riser count, actual riser height, tread count, total horizontal run, and stringer length.",
    webUrl: "https://instabids.ai/us/calculators",
    fields: [
      { key: "totalRiseIn", label: "Total Rise (in)", type: "number", defaultValue: 108, min: 1 },
      { key: "targetRiserIn", label: "Target Riser (in)", type: "number", defaultValue: 7.25, min: 1, step: 0.25 },
      { key: "treadDepthIn", label: "Tread Depth (in)", type: "number", defaultValue: 10.5, min: 1, step: 0.25 },
    ],
    fn: stairGeometry,
  },
  "wheelchair-ramp-slope": {
    slug: "wheelchair-ramp-slope",
    functionName: "wheelchairRampSlope",
    title: "Wheelchair Ramp Slope & Run",
    category: "Decking, Fencing & Carpentry",
    description: "Compute ramp horizontal run, incline angle, and intermediate landing count.",
    webUrl: "https://instabids.ai/us/calculators/wheelchair-ramp-slope",
    fields: [
      { key: "riseIn", label: "Total Rise (in)", type: "number", defaultValue: 24, min: 0.5, step: 0.5 },
      { key: "slopeRatioDenominator", label: "Slope Ratio (1:X)", type: "number", defaultValue: 12, min: 1 },
      { key: "maxSingleRunFt", label: "Max Single Run (ft)", type: "number", defaultValue: 30, min: 1 },
    ],
    fn: wheelchairRampSlope,
  },
  paint: {
    slug: "paint",
    functionName: "paintCoverage",
    title: "Interior/Exterior Paint Coverage",
    category: "Interior, Insulation & Flooring",
    description: "Compute net paintable area and gallons/quarts across coats.",
    webUrl: "https://instabids.ai/us/calculators/paint",
    fields: [
      { key: "wallAreaSqft", label: "Wall Area (sq ft)", type: "number", defaultValue: 1000, min: 1 },
      { key: "coats", label: "Coats", type: "number", defaultValue: 2, min: 1 },
      { key: "coverageSqftPerGallon", label: "Coverage (sq ft/gal)", type: "number", defaultValue: 350, min: 1 },
      { key: "openingsSqft", label: "Openings (sq ft)", type: "number", defaultValue: 100, min: 0 },
    ],
    fn: paintCoverage,
  },
  drywall: {
    slug: "drywall",
    functionName: "drywallSheets",
    title: "Drywall Sheets, Tape & Screws",
    category: "Interior, Insulation & Flooring",
    description: "Compute drywall sheet count, joint tape linear feet, and estimated fastener count.",
    webUrl: "https://instabids.ai/us/calculators/drywall",
    fields: [
      { key: "surfaceAreaSqft", label: "Surface Area (sq ft)", type: "number", defaultValue: 640, min: 1 },
      { key: "sheetLengthFt", label: "Sheet Length (ft)", type: "number", defaultValue: 8, min: 1 },
      { key: "sheetWidthFt", label: "Sheet Width (ft)", type: "number", defaultValue: 4, min: 1 },
      { key: "wastePercent", label: "Waste (%)", type: "number", defaultValue: 10, min: 0 },
    ],
    fn: drywallSheets,
  },
  "tile-grout-mortar": {
    slug: "tile-grout-mortar",
    functionName: "tileAndMortar",
    title: "Tile, Thinset Mortar & Grout",
    category: "Interior, Insulation & Flooring",
    description: "Compute tile count, 50 lb thinset mortar bags, and 10 lb grout bags.",
    webUrl: "https://instabids.ai/us/calculators/tile-grout-mortar",
    fields: [
      { key: "areaSqft", label: "Area (sq ft)", type: "number", defaultValue: 200, min: 1 },
      { key: "tileLengthIn", label: "Tile Length (in)", type: "number", defaultValue: 12, min: 0.5 },
      { key: "tileWidthIn", label: "Tile Width (in)", type: "number", defaultValue: 12, min: 0.5 },
      { key: "wastePercent", label: "Waste (%)", type: "number", defaultValue: 10, min: 0 },
      { key: "mortarSqftPer50lbBag", label: "Mortar Coverage (sq ft/50lb)", type: "number", defaultValue: 80, min: 1 },
      { key: "groutSqftPer10lbBag", label: "Grout Coverage (sq ft/10lb)", type: "number", defaultValue: 100, min: 1 },
    ],
    fn: tileAndMortar,
  },
  "backsplash-tile": {
    slug: "backsplash-tile",
    functionName: "backsplashTile",
    title: "Backsplash Tile Count",
    category: "Interior, Insulation & Flooring",
    description: "Compute kitchen or bath backsplash square footage and tile count.",
    webUrl: "https://instabids.ai/us/calculators/backsplash-tile",
    fields: [
      { key: "widthIn", label: "Backsplash Width (in)", type: "number", defaultValue: 120, min: 1 },
      { key: "heightIn", label: "Backsplash Height (in)", type: "number", defaultValue: 18, min: 1 },
      { key: "tileLengthIn", label: "Tile Length (in)", type: "number", defaultValue: 6, min: 0.5 },
      { key: "tileWidthIn", label: "Tile Width (in)", type: "number", defaultValue: 3, min: 0.5 },
      { key: "wastePercent", label: "Waste (%)", type: "number", defaultValue: 15, min: 0 },
    ],
    fn: backsplashTile,
  },
  "hardwood-flooring": {
    slug: "hardwood-flooring",
    functionName: "hardwoodFlooring",
    title: "Hardwood & Laminate Boxes",
    category: "Interior, Insulation & Flooring",
    description: "Compute flooring area with waste and carton/box count.",
    webUrl: "https://instabids.ai/us/calculators/hardwood-flooring",
    fields: [
      { key: "lengthFt", label: "Room Length (ft)", type: "number", defaultValue: 20, min: 0.1 },
      { key: "widthFt", label: "Room Width (ft)", type: "number", defaultValue: 15, min: 0.1 },
      { key: "sqftPerBox", label: "Sq Ft per Box", type: "number", defaultValue: 20, min: 0.1 },
      { key: "wastePercent", label: "Waste (%)", type: "number", defaultValue: 10, min: 0 },
    ],
    fn: hardwoodFlooring,
  },
  carpet: {
    slug: "carpet",
    functionName: "carpetArea",
    title: "Carpet Area & Roll Length",
    category: "Interior, Insulation & Flooring",
    description: "Compute carpet square feet, square yards, and linear feet of roll.",
    webUrl: "https://instabids.ai/us/calculators/carpet",
    fields: [
      { key: "lengthFt", label: "Room Length (ft)", type: "number", defaultValue: 18, min: 0.1 },
      { key: "widthFt", label: "Room Width (ft)", type: "number", defaultValue: 12, min: 0.1 },
      { key: "rollWidthFt", label: "Roll Width (ft)", type: "number", defaultValue: 12, min: 1 },
      { key: "wastePercent", label: "Waste (%)", type: "number", defaultValue: 10, min: 0 },
    ],
    fn: carpetArea,
  },
  "attic-insulation-sizing": {
    slug: "attic-insulation-sizing",
    functionName: "atticInsulation",
    title: "Attic Blown-In Insulation",
    category: "Interior, Insulation & Flooring",
    description: "Compute added R-value, blown-in depth in inches, and bag count.",
    webUrl: "https://instabids.ai/us/calculators/attic-insulation-sizing",
    fields: [
      { key: "atticAreaSqft", label: "Attic Area (sq ft)", type: "number", defaultValue: 1400, min: 1 },
      { key: "targetRValue", label: "Target R-Value", type: "number", defaultValue: 49, min: 1 },
      { key: "existingRValue", label: "Existing R-Value", type: "number", defaultValue: 13, min: 0 },
      { key: "rPerInch", label: "R-Value per Inch", type: "number", defaultValue: 3.5, min: 0.1, step: 0.1 },
      { key: "bagCoverageSqftAtRAdded", label: "Bag Coverage (sq ft)", type: "number", defaultValue: 40, min: 1 },
    ],
    fn: atticInsulation,
  },
  "btu-hvac-sizing": {
    slug: "btu-hvac-sizing",
    functionName: "btuHvacSizing",
    title: "HVAC BTU & Tonnage Sizing",
    category: "HVAC, Plumbing & Electrical",
    description: "Compute baseline BTU/hr and nominal refrigeration tonnage.",
    webUrl: "https://instabids.ai/us/calculators/btu-hvac-sizing",
    fields: [
      { key: "conditionedSqft", label: "Conditioned Area (sq ft)", type: "number", defaultValue: 2000, min: 1 },
      { key: "ceilingHeightFt", label: "Ceiling Height (ft)", type: "number", defaultValue: 8, min: 1, step: 0.5 },
      { key: "btuPerSqft", label: "Baseline BTU / sq ft", type: "number", defaultValue: 25, min: 1 },
    ],
    fn: btuHvacSizing,
  },
  "cfm-airflow": {
    slug: "cfm-airflow",
    functionName: "cfmAirflow",
    title: "Room Ventilation CFM Airflow",
    category: "HVAC, Plumbing & Electrical",
    description: "Compute room volume (cu ft) and required airflow (CFM) from target ACH.",
    webUrl: "https://instabids.ai/us/calculators/cfm-airflow",
    fields: [
      { key: "lengthFt", label: "Length (ft)", type: "number", defaultValue: 15, min: 0.1 },
      { key: "widthFt", label: "Width (ft)", type: "number", defaultValue: 12, min: 0.1 },
      { key: "heightFt", label: "Ceiling Height (ft)", type: "number", defaultValue: 8, min: 0.1 },
      { key: "airChangesPerHour", label: "Air Changes / Hr (ACH)", type: "number", defaultValue: 6, min: 0.5, step: 0.5 },
    ],
    fn: cfmAirflow,
  },
  "bathroom-exhaust-fan": {
    slug: "bathroom-exhaust-fan",
    functionName: "bathroomExhaustFan",
    title: "Bathroom Exhaust Fan CFM",
    category: "HVAC, Plumbing & Electrical",
    description: "Compute minimum exhaust fan CFM under 1 CFM/sq ft and 8 ACH baselines (min 50 CFM).",
    webUrl: "https://instabids.ai/us/calculators/bathroom-exhaust-fan",
    fields: [
      { key: "areaSqft", label: "Bathroom Area (sq ft)", type: "number", defaultValue: 80, min: 1 },
      { key: "ceilingHeightFt", label: "Ceiling Height (ft)", type: "number", defaultValue: 8, min: 1, step: 0.5 },
    ],
    fn: bathroomExhaustFan,
  },
  "dehumidifier-sizing": {
    slug: "dehumidifier-sizing",
    functionName: "dehumidifierSizing",
    title: "Dehumidifier Pints/Day Sizing",
    category: "HVAC, Plumbing & Electrical",
    description: "Compute residential dehumidifier capacity in pints/day by area and dampness.",
    webUrl: "https://instabids.ai/us/calculators/dehumidifier-sizing",
    fields: [
      { key: "areaSqft", label: "Space Area (sq ft)", type: "number", defaultValue: 1000, min: 1 },
      { key: "dampness", label: "Dampness Level", type: "select", defaultValue: "moderate", options: ["mild", "moderate", "very_damp", "wet"] },
    ],
    fn: dehumidifierSizing,
  },
  "water-heater-sizing": {
    slug: "water-heater-sizing",
    functionName: "waterHeaterSizing",
    title: "Water Heater FHR & Peak GPM",
    category: "HVAC, Plumbing & Electrical",
    description: "Compute storage-tank First-Hour Rating (gallons) and tankless peak flow rate (GPM).",
    webUrl: "https://instabids.ai/us/calculators/water-heater-sizing",
    fields: [
      { key: "occupants", label: "Household Occupants", type: "number", defaultValue: 4, min: 1 },
      { key: "simultaneousShowers", label: "Simultaneous Showers", type: "number", defaultValue: 2, min: 0 },
      { key: "simultaneousFaucets", label: "Simultaneous Faucets", type: "number", defaultValue: 1, min: 0 },
      { key: "showerGpm", label: "Shower Flow (GPM)", type: "number", defaultValue: 2, min: 0.1, step: 0.1 },
      { key: "faucetGpm", label: "Faucet Flow (GPM)", type: "number", defaultValue: 1, min: 0.1, step: 0.1 },
    ],
    fn: waterHeaterSizing,
  },
  "electrical-panel-load": {
    slug: "electrical-panel-load",
    functionName: "electricalPanelLoad",
    title: "Electrical Panel Demand Load",
    category: "HVAC, Plumbing & Electrical",
    description: "Compute simplified residential general lighting/appliance demand VA and amps.",
    webUrl: "https://instabids.ai/us/calculators/electrical-panel-load",
    fields: [
      { key: "conditionedSqft", label: "Conditioned Area (sq ft)", type: "number", defaultValue: 2200, min: 1 },
      { key: "smallApplianceCircuits", label: "Small-Appliance Circuits", type: "number", defaultValue: 2, min: 0 },
      { key: "laundryCircuits", label: "Laundry Circuits", type: "number", defaultValue: 1, min: 0 },
      { key: "fixedAppliancesVa", label: "Fixed Appliances (VA)", type: "number", defaultValue: 8000, min: 0 },
      { key: "voltage", label: "Service Voltage (V)", type: "number", defaultValue: 240, min: 120 },
    ],
    fn: electricalPanelLoad,
  },
  "solar-battery-sizing": {
    slug: "solar-battery-sizing",
    functionName: "solarBatterySizing",
    title: "Solar Battery Bank Sizing",
    category: "HVAC, Plumbing & Electrical",
    description: "Compute usable and nominal residential battery storage capacity in kWh.",
    webUrl: "https://instabids.ai/us/calculators/solar-battery-sizing",
    fields: [
      { key: "dailyLoadKwh", label: "Daily Backup Load (kWh)", type: "number", defaultValue: 15, min: 0.1 },
      { key: "backupDays", label: "Backup Days", type: "number", defaultValue: 1, min: 0.25, step: 0.25 },
      { key: "depthOfDischarge", label: "Depth of Discharge (0-1)", type: "number", defaultValue: 0.85, min: 0.1, step: 0.05 },
      { key: "roundTripEfficiency", label: "Round-Trip Efficiency (0-1)", type: "number", defaultValue: 0.9, min: 0.1, step: 0.05 },
    ],
    fn: solarBatterySizing,
  },
  mulch: {
    slug: "mulch",
    functionName: "mulchVolume",
    title: "Mulch Volume & Bags",
    category: "Landscaping & Pool",
    description: "Compute bulk mulch cubic feet, cubic yards, and standard bag count.",
    webUrl: "https://instabids.ai/us/calculators/mulch",
    fields: [
      { key: "areaSqft", label: "Bed Area (sq ft)", type: "number", defaultValue: 400, min: 1 },
      { key: "depthIn", label: "Depth (in)", type: "number", defaultValue: 3, min: 0.5, step: 0.5 },
      { key: "bagCuft", label: "Bag Volume (cu ft)", type: "number", defaultValue: 2, min: 0.5, step: 0.5 },
    ],
    fn: mulchVolume,
  },
  gravel: {
    slug: "gravel",
    functionName: "gravelVolume",
    title: "Gravel Volume & Tonnage",
    category: "Landscaping & Pool",
    description: "Compute crushed stone cubic yards and estimated short tons.",
    webUrl: "https://instabids.ai/us/calculators/gravel",
    fields: [
      { key: "lengthFt", label: "Length (ft)", type: "number", defaultValue: 30, min: 0.1 },
      { key: "widthFt", label: "Width (ft)", type: "number", defaultValue: 10, min: 0.1 },
      { key: "depthIn", label: "Depth (in)", type: "number", defaultValue: 4, min: 0.5, step: 0.5 },
      { key: "tonsPerCubicYard", label: "Tons / Cubic Yard", type: "number", defaultValue: 1.4, min: 0.5, step: 0.1 },
      { key: "wastePercent", label: "Waste (%)", type: "number", defaultValue: 10, min: 0 },
    ],
    fn: gravelVolume,
  },
  "artificial-turf": {
    slug: "artificial-turf",
    functionName: "artificialTurfArea",
    title: "Artificial Turf & Infill",
    category: "Landscaping & Pool",
    description: "Compute synthetic turf area, roll linear feet, and infill weight in pounds.",
    webUrl: "https://instabids.ai/us/calculators/artificial-turf",
    fields: [
      { key: "lengthFt", label: "Length (ft)", type: "number", defaultValue: 30, min: 0.1 },
      { key: "widthFt", label: "Width (ft)", type: "number", defaultValue: 20, min: 0.1 },
      { key: "rollWidthFt", label: "Roll Width (ft)", type: "number", defaultValue: 15, min: 1 },
      { key: "infillLbsPerSqft", label: "Infill (lbs/sq ft)", type: "number", defaultValue: 1.5, min: 0, step: 0.1 },
      { key: "wastePercent", label: "Waste (%)", type: "number", defaultValue: 10, min: 0 },
    ],
    fn: artificialTurfArea,
  },
  "grass-seed": {
    slug: "grass-seed",
    functionName: "grassSeed",
    title: "Lawn Grass Seed Weight",
    category: "Landscaping & Pool",
    description: "Compute grass seed pounds needed for a target application rate.",
    webUrl: "https://instabids.ai/us/calculators/grass-seed",
    fields: [
      { key: "areaSqft", label: "Lawn Area (sq ft)", type: "number", defaultValue: 5000, min: 1 },
      { key: "lbsPer1000Sqft", label: "Rate (lbs / 1,000 sq ft)", type: "number", defaultValue: 5, min: 0.5, step: 0.5 },
    ],
    fn: grassSeed,
  },
  "pool-pump-sizing": {
    slug: "pool-pump-sizing",
    functionName: "poolPumpSizing",
    title: "Pool Pump Turnover GPM",
    category: "Landscaping & Pool",
    description: "Compute required pool pump circulation flow rate (GPM) for a turnover window.",
    webUrl: "https://instabids.ai/us/calculators/pool-pump-sizing",
    fields: [
      { key: "poolGallons", label: "Pool Volume (gal)", type: "number", defaultValue: 15000, min: 100 },
      { key: "turnoverHours", label: "Turnover Window (hr)", type: "number", defaultValue: 8, min: 1, step: 0.5 },
    ],
    fn: poolPumpSizing,
  },
  "square-footage": {
    slug: "square-footage",
    functionName: "squareFootage",
    title: "Square Footage Converter",
    category: "Universal Geometry & Volume",
    description: "Compute rectangular area in sq ft, sq yd, sq m, and acres.",
    webUrl: "https://instabids.ai/us/calculators/square-footage",
    fields: [
      { key: "lengthFt", label: "Length (ft)", type: "number", defaultValue: 50, min: 0.1 },
      { key: "widthFt", label: "Width (ft)", type: "number", defaultValue: 40, min: 0.1 },
    ],
    fn: squareFootage,
  },
  "cubic-yard": {
    slug: "cubic-yard",
    functionName: "cubicYards",
    title: "Cubic Yards Volume",
    category: "Universal Geometry & Volume",
    description: "Compute rectangular volume in cubic feet, cubic yards, and cubic meters.",
    webUrl: "https://instabids.ai/us/calculators/cubic-yard",
    fields: [
      { key: "lengthFt", label: "Length (ft)", type: "number", defaultValue: 18, min: 0.1 },
      { key: "widthFt", label: "Width (ft)", type: "number", defaultValue: 9, min: 0.1 },
      { key: "depthFt", label: "Depth (ft)", type: "number", defaultValue: 1.5, min: 0.05, step: 0.1 },
    ],
    fn: cubicYards,
  },
  "pipe-volume": {
    slug: "pipe-volume",
    functionName: "pipeVolume",
    title: "Cylindrical Pipe Volume",
    category: "Universal Geometry & Volume",
    description: "Compute internal pipe volume in cubic feet, US gallons, and liters.",
    webUrl: "https://instabids.ai/us/calculators/pipe-volume",
    fields: [
      { key: "innerDiameterIn", label: "Inner Diameter (in)", type: "number", defaultValue: 4, min: 0.1, step: 0.25 },
      { key: "lengthFt", label: "Pipe Length (ft)", type: "number", defaultValue: 100, min: 0.1 },
    ],
    fn: pipeVolume,
  },
  "tank-volume": {
    slug: "tank-volume",
    functionName: "tankVolumeCylinder",
    title: "Cylindrical Tank Capacity",
    category: "Universal Geometry & Volume",
    description: "Compute vertical cylindrical tank capacity in cubic feet, US gallons, and liters.",
    webUrl: "https://instabids.ai/us/calculators/tank-volume",
    fields: [
      { key: "diameterFt", label: "Tank Diameter (ft)", type: "number", defaultValue: 6, min: 0.1, step: 0.5 },
      { key: "heightFt", label: "Tank Height (ft)", type: "number", defaultValue: 8, min: 0.1, step: 0.5 },
    ],
    fn: tankVolumeCylinder,
  },
};

export interface CalculatorSummary {
  slug: string;
  functionName: string;
  title: string;
  category: CalculatorCategory;
  description: string;
  webUrl: string;
}

export function listCalculators(): CalculatorSummary[] {
  return Object.values(CALCULATOR_REGISTRY)
    .map(({ slug, functionName, title, category, description, webUrl }) => ({
      slug,
      functionName,
      title,
      category,
      description,
      webUrl,
    }))
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

export function getCalculator(slug: string): CalculatorEntry {
  const entry = CALCULATOR_REGISTRY[slug];
  if (!entry) {
    throw new RangeError(`Unknown calculator slug: ${slug}`);
  }
  return entry;
}

export function calculate(slug: string, input: Record<string, unknown>): Record<string, unknown> {
  const entry = getCalculator(slug);
  return entry.fn(input);
}
