import { config } from 'vitest-browser-vue'
import ripple from '@/composables/directives/ripple'

// 测试环境统一加载全局样式，保证组件渲染效果与真实页面一致
import '@/styles/index.css'
import '@/styles/variables.css'

import 'virtual:uno.css'

// 注册全局指令
config.global.directives = { ripple }
