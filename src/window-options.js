export const PET_WINDOW_SIZE = {
  width: 180,
  height: 180
};

export function getCenteredPetWindowBounds(display) {
  const { workArea } = display;

  return {
    x: Math.round(workArea.x + (workArea.width - PET_WINDOW_SIZE.width) / 2),
    y: Math.round(workArea.y + (workArea.height - PET_WINDOW_SIZE.height) / 2),
    width: PET_WINDOW_SIZE.width,
    height: PET_WINDOW_SIZE.height
  };
}

export function createPetWindowOptions(preloadPath) {
  return {
    width: PET_WINDOW_SIZE.width,
    height: PET_WINDOW_SIZE.height,
    show: false,
    resizable: false,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false
    }
  };
}
