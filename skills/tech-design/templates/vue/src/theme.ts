import { ref } from 'vue'
export const dark = ref(matchMedia('(prefers-color-scheme: dark)').matches)
export function applyTheme(value=dark.value) {
  document.documentElement.dataset.theme=value?'dark':'light'
  dark.value=value
}
export const seriesColors=['var(--accent)','var(--important)','var(--tip)','var(--warning)','var(--error)']
