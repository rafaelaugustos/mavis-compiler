import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import Layout from './Layout.vue'
import Home from './home/Home.vue'
import './styles/tokens.css'
import './styles/docs.css'
import './styles/navigation-status.css'
import './styles/home.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('Home', Home)
  },
} satisfies Theme
