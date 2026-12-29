// Two-level geothermal geyser basin definitions
// Coordinate system: world width 1900+, height 630 (viewport 1120x630)

export const LEVELS = [
  {
    id: 1,
    name: "Basin 01: Calm Geothermal Shelf",
    description: "A calm beginner basin. Practice movement, adjust the aperture rig, capture the silhouette, and reach the exit.",
    worldWidth: 1450,
    lightDuration: 95, // generous time for learning
    spawn: { x: 80, y: 490 },
    exit: { x: 1290, y: 310, w: 58, h: 80 },
    platforms: [
      // Wide safe starting platform for learning movement & friction
      { x: 0, y: 560, w: 380, h: 70 },
      // Small gap -> low stepping stone
      { x: 440, y: 525, w: 150, h: 24 },
      // Raised stone obstacle on the mid-platform to jump over
      { x: 650, y: 485, w: 220, h: 24 },
      { x: 745, y: 452, w: 34, h: 33 },
      // Elevated aperture station perch (reachable from mid-platform)
      { x: 430, y: 390, w: 190, h: 22 },
      // Upper stepping platform with small gap
      { x: 935, y: 430, w: 180, h: 24 },
      // Final exit platform
      { x: 1175, y: 380, w: 275, h: 250 },
    ],
    vents: [
      // One gentle, slow-cycling vent between the upper platform and exit
      { x: 1005, y: 430, w: 46, plumeHeight: 165, cycle: 7.0, phase: 0.5, warnDur: 1.6, eruptDur: 1.2 },
    ],
    rigs: [
      {
        id: "rig-1a",
        label: "Basalt Spire",
        x: 525,
        y: 345,
        targetIris: 0.45,
        targetFocus: 0.50,
        tolerance: 0.1,
        silhouette: "spire",
      },
    ],
  },
  {
    id: 2,
    name: "Basin 02: Upper Caldera Ventfield",
    description: "Faster eruption cycles and wide zero-friction gaps. Capture all 4 silhouettes.",
    worldWidth: 2350,
    lightDuration: 90,
    spawn: { x: 65, y: 490 },
    exit: { x: 2210, y: 170, w: 54, h: 80 },
    platforms: [
      { x: 0, y: 560, w: 360, h: 70 },
      { x: 430, y: 500, w: 230, h: 24 },
      { x: 740, y: 440, w: 220, h: 24 },
      { x: 1040, y: 500, w: 260, h: 24 },
      { x: 1380, y: 410, w: 230, h: 24 },
      { x: 1690, y: 330, w: 230, h: 24 },
      { x: 1990, y: 250, w: 360, h: 380 },
      // Elevated optical perches
      { x: 240, y: 390, w: 150, h: 20 },
      { x: 580, y: 320, w: 160, h: 20 },
      { x: 1120, y: 310, w: 170, h: 20 },
      { x: 1530, y: 220, w: 160, h: 20 },
    ],
    vents: [
      { x: 520, y: 500, w: 46, plumeHeight: 240, cycle: 4.4, phase: 0.2, warnDur: 1.1, eruptDur: 1.4 },
      { x: 830, y: 440, w: 46, plumeHeight: 240, cycle: 4.2, phase: 1.9, warnDur: 1.1, eruptDur: 1.4 },
      { x: 1150, y: 500, w: 46, plumeHeight: 260, cycle: 4.5, phase: 0.8, warnDur: 1.1, eruptDur: 1.5 },
      { x: 1470, y: 410, w: 46, plumeHeight: 250, cycle: 4.0, phase: 2.6, warnDur: 1.0, eruptDur: 1.4 },
      { x: 1780, y: 330, w: 46, plumeHeight: 230, cycle: 4.3, phase: 1.4, warnDur: 1.0, eruptDur: 1.4 },
    ],
    rigs: [
      {
        id: "rig-2a",
        label: "Obsidian Arch",
        x: 310,
        y: 345,
        targetIris: 0.26,
        tolerance: 0.075,
        silhouette: "arch",
      },
      {
        id: "rig-2b",
        label: "Thermal Stag",
        x: 655,
        y: 275,
        targetIris: 0.78,
        tolerance: 0.075,
        silhouette: "stag",
      },
      {
        id: "rig-2c",
        label: "Caldera Prism",
        x: 1200,
        y: 265,
        targetIris: 0.48,
        tolerance: 0.075,
        silhouette: "prism",
      },
      {
        id: "rig-2d",
        label: "Vent Sentinel",
        x: 1605,
        y: 175,
        targetIris: 0.62,
        tolerance: 0.075,
        silhouette: "spire",
      },
    ],
  },
];
