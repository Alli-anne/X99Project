export const isProjectKey = key => key.startsWith('x99-') || key === 'selectedImages'
  || ['projectButtonStyle', 'projectBorderSettings', 'projectColorSettings'].includes(key);

export function clearProjectSettings(...stores) {
  stores.forEach(store => Object.keys(store).filter(isProjectKey).forEach(key => store.removeItem(key)));
}
