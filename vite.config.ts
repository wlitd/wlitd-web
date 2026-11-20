import path from 'node:path'
import VueI18nPlugin from '@intlify/unplugin-vue-i18n/vite'
import vue from '@vitejs/plugin-vue'
import VueJSx from '@vitejs/plugin-vue-jsx'
import { playwright } from '@vitest/browser-playwright'
import UnoCSS from 'unocss/vite'
import AutoImport from 'unplugin-auto-import/vite'
import { NaiveUiResolver } from 'unplugin-vue-components/resolvers'
import Components from 'unplugin-vue-components/vite'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

// Static regex patterns to avoid re-compilation on every call
const COMPONENT_INCLUDE_PATTERN = [/\.vue$/, /\.vue\?vue/, /\.tsx$/]
// 排除测试文件，避免其被当作组件扫描并生成非法的 d.ts 声明
const COMPONENT_GLOB_EXCLUDE_PATTERN = ['**/*.spec.*', '**/*.test.*']

// https://vite.dev/config/
export default ({ mode }: { mode: string }) => {
  const { VITE_PUBLIC_PATH } = loadEnv(mode, process.cwd())

  return defineConfig({
    // 配置 Nginx 代理的基础路径
    base: VITE_PUBLIC_PATH || '/',

    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, 'src')
      }
    },

    plugins: [
      vue(),
      VueJSx(),
      UnoCSS(),
      VueI18nPlugin({
        include: []
      }),
      AutoImport({
        imports: [
          'vue',
          '@vueuse/core',
          'pinia',
          'vue-router',
          {
            'naive-ui': ['useDialog', 'useMessage', 'useNotification', 'useLoadingBar']
          }
        ],
        dirs: [
          './src/composables/**',
          './src/plugins/**',
          './src/router/**',
          './src/stores/**',
          './src/utils/**'
        ],
        vueTemplate: true,
        dts: 'src/auto-imports.d.ts'
      }),
      Components({
        resolvers: [NaiveUiResolver()],
        extensions: ['vue', 'tsx'],
        include: COMPONENT_INCLUDE_PATTERN,
        globsExclude: COMPONENT_GLOB_EXCLUDE_PATTERN,
        dts: 'src/components.d.ts'
      })
    ],

    test: {
      setupFiles: ['./src/test/setup.ts'],
      browser: {
        provider: playwright(),
        enabled: true,
        instances: [
          { browser: 'chromium' }
        ]
      }
    }
  })
}
