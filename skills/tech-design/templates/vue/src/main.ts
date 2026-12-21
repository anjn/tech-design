import { createApp } from 'vue'
import './styles/tailwind.css'
import { applyTheme } from './theme'
import App from './App.vue'
applyTheme()
createApp(App).mount('#app')
