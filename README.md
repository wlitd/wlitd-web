# wlitd-web

A Vue 3 application using Vite, TypeScript, and various modern frontend tools.

**Preview:** [https://wlitd.com/web/login](https://wlitd.com/web/login)

## Dependency Management

This project uses [taze](https://github.com/antfu-collective/taze#readme) to manage and update dependencies.

Taze can be run without installation using npx:

```bash
# Check for dependency updates
npx taze

# Update dependencies (writes to package.json and auto installs after confirmation)
npx taze -w -i

# Check for major version updates (includes breaking changes)
npx taze major

# Check for minor version updates
npx taze minor

# Check for patch version updates
npx taze patch

# Get help
npx taze --help
```

## Routing and Layout System

This project uses manual routing with Vue Router and a custom layout system. Routes are defined in `src/router/routes.ts` and converted to navigation menus using the `useMenuOpts` composable.

### Route Definition

Routes are manually configured in `src/router/routes.ts`. Each route can define metadata including translation keys, icons, and additional options:

```ts
const routes = {
  name: 'User',
  path: 'user',
  component: () => import('@/pages/system/user.vue'),
  meta: {
    titleKey: 'user',
    icon: 'i-icon-park-outline:user',
    i18n: {
      zh: '用户管理',
      en: 'User Management'
    },
    inMenu: true, // Whether to show in menu (defaults to true)
    keepAlive: false, // Whether to cache the route (defaults to false)
    inTab: true, // Whether to show in tabs (defaults to true)
    requiresAuth: false, // Whether authorization is required (defaults to false)
    group: false, // Whether this is a menu group (defaults to false)
    divider: undefined // Divider position: 'prefix' | 'suffix' | 'all'
  }
}
```

The RouteMeta interface includes these properties:
- `titleKey`: Key for i18n translation
- `icon`: CSS class for the menu icon
- `i18n`: Translation data for different languages
- `inMenu`: Whether the route appears in the menu (defaults to true)
- `keepAlive`: Whether to cache the route component (defaults to false)
- `inTab`: Whether to show the route in tabs (defaults to true)
- `requiresAuth`: Whether authentication is required (defaults to false)
- `group`: Whether this route acts as a menu group (defaults to false)
- `divider`: Position of dividers around menu items ('prefix' | 'suffix' | 'all')

### Layout Configuration

Layouts are implemented by defining layout components in `src/layouts/` and specifying them as route components. The project supports three built-in layouts:

- **Default**: Full-featured layout with header, sidebar, and footer
- **Simple**: Simplified layout with minimal components
- **Blank**: Blank layout for special pages (e.g., login page)

#### Dynamic Layout Switching

The project supports dynamic layout switching through a Pinia store and layout handle component:

1. **Layout Store** (`src/stores/layout.ts`): Manages current layout state with persistence
   - `currentLayout`: Currently active layout name ('Default' | 'Simple' | 'Blank')
   - `setLayout(name)`: Method to change the current layout
   - Persisted to localStorage for user preference retention

2. **Layout Handle** (`src/components/layouts/LayoutHandle.vue`): Dynamically renders the appropriate layout
   - Creates a mapping table for layout components
   - Determines which layout to use based on route meta or store state
   - Routes can specify a fixed layout via `meta.layout` property

**Usage Examples:**

Set a fixed layout for a specific route:
```ts
const loginRoute = {
  path: '/login',
  component: () => import('@/pages/login.vue'),
  meta: {
    inMenu: false,
    inTab: false,
    layout: 'Blank'
  }
}
```

Dynamically switch layout in component:
```ts
const layoutStore = useLayoutStore()
layoutStore.setLayout('Simple') // Switch to Simple layout
```

Layout routes can be defined with the `inMenu: false` meta property to indicate they are structural and should not appear as menu items:

```ts
const routes = {
  path: '/',
  component: () => import('@/components/layouts/LayoutHandle.vue'),
  meta: { inMenu: false },
  children: [
    // Child routes
  ]
}
```

Routes with `inMenu: false` will not appear in the navigation menu but their children may still be accessible.

### Menu Generation

The `useMenuOpts` composable in `src/composables/useMenuOpts.ts` automatically converts routes to menu options for the Naive UI menu component. It processes route metadata to generate menu labels, icons, and hierarchical structure. The composable handles:

- Recursive processing of nested routes
- Filtering of routes based on the `inMenu` property
- Promotion of child routes when parent has `inMenu: false`
- Adding dividers based on the `divider` property
- Creating grouped menu sections using the `group` property
- Handling route icons and internationalized labels

### Internationalization (i18n)

Translation data is stored in route metadata and automatically registered with vue-i18n through the plugin in `src/plugins/locale.ts`. Translation keys are defined in route meta with the `titleKey` property and localized texts in the `i18n` object. The locale store in `src/stores/locale.ts` manages the current language setting.

### Theme System

The application supports custom themes with dynamic primary colors and dark mode. The theme store (`src/stores/theme.ts`) manages theme state including:
- Dark/light mode toggle using `useDark()` from VueUse
- Dynamic primary color selection from preset colors
- Automatic generation of theme color variants (hover, pressed, suppl)
- Persistence of theme preferences to localStorage

Theme colors are applied through Naive UI's theme override system.

## Custom UI Components

This project includes a collection of custom UI components built on top of Naive UI.

### AsyncUpload

An async chunked file upload component with drag-and-drop support, breakpoint resume, and instant upload via MD5 deduplication.

**Features:**
- Drag-and-drop file upload zone with file type / size validation
- Chunked upload with configurable concurrency and per-chunk retry
- Breakpoint resume — only re-uploads failed or pending chunks
- Instant upload (deduplication) when the server already holds the file
- Pause / resume / retry per file
- Floating upload list panel with file-type icons (vscode-icons)
- Bottom-aligned loading bar on each list item
- Custom `beforeRemove` hook for server-side cleanup before deletion
- `fileComplete` event per completed file, carrying server-side file ID

**Usage:**
```vue
<script setup lang="ts">
import type { AsyncUploadCtx, AsyncUploadInst } from '@/components/ui/async-upload/types'
import { mockInitUpload, mockMergeChunks, mockUploadChunk } from '@/api/asyncUploadApi'

const uploadRef = ref<AsyncUploadInst>()

function handleFileComplete(ctx?: AsyncUploadCtx): void {
  console.log('Upload complete, fileId:', ctx?.fileId)
}
</script>

<template>
  <AsyncUpload
    ref="uploadRef"
    ins-id="demo"
    :init-fn="mockInitUpload"
    :upload-chunk-fn="mockUploadChunk"
    :merge-chunks-fn="mockMergeChunks"
    @file-complete="handleFileComplete"
  />
</template>
```

### RippleButton

A button component with ripple effect on click. Extends Naive UI's NButton with water ripple animation.

**Features:**
- Full support for Naive UI button types (default, primary, info, success, warning, error, etc.)
- Multiple variants: strong, secondary, tertiary, quaternary
- Size options: tiny, small, medium, large
- Special types: dashed, text, link
- Ghost button style
- Loading and disabled states
- Circle and round shapes
- Icon support with slots
- Form integration (inherits size and disabled state from NFormItem)

**Usage:**
```vue
<template>
  <RippleButton type="primary" @click="handleClick">
    Click Me
  </RippleButton>

  <RippleButton circle>
    <template #icon>
      <div class="i-mdi:reload" />
    </template>
  </RippleButton>
</template>
```

**Directive:** `v-ripple` - Adds ripple effect to any element

### Segmented

A segmented control component with smooth sliding thumb animation.

**Features:**
- Sliding thumb indicator with smooth transitions
- Multiple sizes: small, medium, large
- Block mode for full-width layout
- Disabled state (global and per-item)
- Custom label rendering via slots
- Form integration
- Responsive to container resize
- Works reliably in dynamic containers like modals

**Usage:**
```vue
<script setup lang="ts">
const options = [
  { label: 'Daily', value: 'daily' },
  { label: 'Weekly', value: 'weekly' },
  { label: 'Monthly', value: 'monthly' }
]
const value = ref('daily')
</script>

<template>
  <Segmented v-model:value="value" :options="options" @change="handleChange" />
</template>
```

### FloatInput

An input component with floating label animation.

**Features:**
- Floating label that animates when focused or has value
- Support for text and textarea types
- Form integration (inherits size, disabled, and validation status)
- Prefix, suffix, clear icon, and password visibility toggle slots
- Character count slot
- Validation status display (warning, error)
- Multiple sizes
- Long label truncation with ellipsis

**Usage:**
```vue
<template>
  <FloatInput
    v-model:value="text"
    placeholder="Enter something"
    type="textarea"
  >
    <template #prefix>
      <div class="i-mdi:search" />
    </template>
  </FloatInput>
</template>
```

### FloatInputNumber

An input number component with floating label animation.

**Features:**
- Floating label that animates when focused or has value
- Inherits all properties from Naive UI's InputNumber
- Custom increment/decrement button slots
- Custom parse and format functions (e.g., thousand separators)
- Prefix and suffix slots
- Form integration
- Multiple sizes
- Long label truncation with ellipsis

**Usage:**
```vue
<script setup lang="ts">
import { ref } from 'vue'

const value = ref<number>(0)
</script>

<template>
  <FloatInputNumber v-model:value="value" placeholder="Please Input Number" />

  <FloatInputNumber placeholder="Custom Buttons" button-placement="both">
    <template #prefix>
      <span>￥</span>
    </template>
    <template #minus-icon>
      <div class="i-mdi:arrow-down-bold" />
    </template>
    <template #add-icon>
      <div class="i-mdi:arrow-up-bold" />
    </template>
  </FloatInputNumber>
</template>
```

### FloatDatePicker

A date picker component with floating label animation.

**Features:**
- Floating label that animates when focused or has value
- Inherits all properties from Naive UI's DatePicker
- Multiple picker types: date, datetime, month, year, quarter, week
- Custom date format configuration
- Scoped slots for clear, now, and confirm buttons
- Custom navigation icon slots
- Form integration (inherits size, disabled, and validation status)
- Multiple sizes (small, medium, large)
- Long label truncation with ellipsis
- Theme-aware styling

**Usage:**
```vue
<script setup lang="ts">
import { ref } from 'vue'

const dateValue = ref<number | null>(1780329600000)
</script>

<template>
  <FloatDatePicker v-model:value="dateValue" placeholder="Please Select Date" />

  <FloatDatePicker
    v-model:value="dateValue"
    type="month"
    format="y年 M月"
    year-format="y年"
    month-format="M月"
    placeholder="Month with Format"
  >
    <template #date-icon>
      <div class="i-mdi-calendar-clock" />
    </template>
  </FloatDatePicker>
</template>
```

### FloatTimePicker

A time picker component with floating label animation.

**Features:**
- Floating label that animates when focused or has value
- Inherits all properties from Naive UI's TimePicker
- Custom icon slot support
- Form integration (inherits size, disabled, and validation status)
- Multiple sizes (small, medium, large)
- Long label truncation with ellipsis
- Theme-aware styling

**Usage:**
```vue
<script setup lang="ts">
import { ref } from 'vue'

const timeValue = ref<number | null>(1183135260000)
</script>

<template>
  <FloatTimePicker v-model:value="timeValue" placeholder="Please Select Time" />

  <FloatTimePicker placeholder="Custom Icon">
    <template #icon>
      <div class="i-mdi-clock" />
    </template>
  </FloatTimePicker>
</template>
```

### FloatSelect

A select component with floating label animation.

**Features:**
- Floating label that animates when focused or has value
- Inherits all properties from Naive UI's Select
- Custom slots support (header, action, empty, arrow)
- Form integration (inherits size, disabled, and validation status)
- Multiple selection support
- Filterable option support
- Multiple sizes (tiny, small, medium, large)
- Long label truncation with ellipsis
- Theme-aware styling

**Usage:**
```vue
<script setup lang="ts">
import type { SelectOption } from 'naive-ui'
import { ref } from 'vue'

const opts: SelectOption[] = [
  {
    label: 'Everybody\'s Got Something to Hide Except Me and My Monkey',
    value: 'song0',
    disabled: true
  },
  {
    label: 'Drive My Car',
    value: 'song1'
  },
  {
    label: 'Norwegian Wood',
    value: 'song2'
  }
]
const selectValue = ref<string>('')
</script>

<template>
  <FloatSelect v-model:value="selectValue" :options="opts" placeholder="Please Select" />

  <FloatSelect placeholder="Custom Slots">
    <template #header>
      <NText strong>Header</NText>
    </template>
    <template #action>
      <div class="flex justify-end">
        <NButton>Action</NButton>
      </div>
    </template>
    <template #empty>
      <NText>Empty</NText>
    </template>
  </FloatSelect>
</template>
```

### ExpandSelect

A select component that supports dynamic option expansion. Extends FloatSelect with a built-in input and add button in the dropdown action area.

**Features:**
- Inherits all properties and behaviors from FloatSelect
- Built-in input and add button in the dropdown action area
- Add a new option by clicking the "Add Option" button or pressing Enter
- Emits the `addOpt` event with the entered text so the options list can be extended dynamically
- Ignores empty input and clears the input after a successful add
- Floating label animation
- Form integration (inherits size, disabled, and validation status)

**Usage:**
```vue
<script setup lang="ts">
import type { SelectOption } from 'naive-ui'
import { reactive, ref } from 'vue'

const opts: SelectOption[] = reactive([
  {
    label: 'Drive My Car',
    value: 'song1'
  },
  {
    label: 'Norwegian Wood',
    value: 'song2'
  }
])
const selectValue = ref<string>('')

function addOpt(opt: string): void {
  opts.push({ label: opt, value: opt })
}
</script>

<template>
  <ExpandSelect v-model:value="selectValue" placeholder="Please Select" :options="opts" @add-opt="addOpt" />
</template>
```

### Fieldset

A fieldset component with optional collapsible functionality.

**Features:**
- Legend title with optional toggle button
- Collapsible content with smooth animations
- Multiple sizes
- Form integration
- Controlled expand/collapse state

**Usage:**
```vue
<template>
  <Fieldset legend="Basic Information" toggleable>
    <p>Content goes here...</p>
  </Fieldset>
</template>
```

### SpeedDial

A floating action button with expandable menu items.

**Features:**
- Multiple layout types: linear, circle, semi-circle, quarter-circle
- Configurable directions (up, down, left, right, and combinations)
- Multiple sizes
- Tooltip support for items
- Staggered animation delays
- Custom button and item rendering via slots
- Disabled state

**Usage:**
```vue
<template>
  <SpeedDial
    :items="items"
    direction="up"
    type="linear"
    @click="handleItemClick"
  />
</template>
```

### Dock

A macOS-style dock component with magnification effect and frosted glass background.

**Features:**
- Four positions: top, bottom, left, right
- Magnification effect on hover (like macOS dock)
- Frosted glass background with light/dark mode support
- Tooltip support via Naive UI Popover props
- Icon render function support (like Naive UI)
- Multiple sizes

**Usage:**
```vue
<script setup lang="ts">
import type { DockItem } from '@/components/ui/dock/types'

const dockItems: DockItem[] = [
  { key: 'home', icon: () => h('div', { class: 'i-mdi:home' }), label: 'Home' },
  { key: 'search', icon: () => h('div', { class: 'i-mdi:magnify' }), label: 'Search' },
  { key: 'settings', icon: () => h('div', { class: 'i-mdi:cog' }), label: 'Settings' }
]
</script>

<template>
  <div class="relative w-full h-40">
    <Dock :items="dockItems" position="bottom" />
  </div>
</template>
```

### Conversations

A conversation list component with grouping support.

**Features:**
- Grouped or flat list display
- Active state management
- Loading state per item
- Disabled state per item
- Custom icon and label rendering via slots
- Menu dropdown support for each item
- Ripple effect on hover

**Usage:**
```vue
<script setup lang="ts">
const conversations = [
  {
    key: '1',
    label: 'Conversation 1',
    icon: 'i-mdi:message',
    group: 'Recent'
  },
  {
    key: '2',
    label: 'Conversation 2',
    icon: 'i-mdi:message',
    disabled: true
  }
]
</script>

<template>
  <Conversations
    v-model:active-key="activeKey"
    :items="conversations"
    groupable
    @change="handleConversationChange"
  >
    <template #icon="{ conv }">
      <Component :is="conv.icon" />
    </template>
  </Conversations>
</template>
```

### OrgChart

An organization chart component for displaying hierarchical data.

**Features:**
- Tree structure visualization
- Custom node rendering
- Expand/collapse nodes
- Horizontal and vertical layouts

## Component Demo System

The project includes a demo system for showcasing components:

- **ComponentDemo**: Individual demo wrapper with code display
- **ComponentDemos**: Grid layout container for multiple demos (supports 1 or 2 columns)

## Project Structure

```
src/
├── assets/              # Static assets
├── components/          # Reusable components
│   ├── icons/          # Icon components
│   ├── layouts/        # Layout components
│   └── ui/             # UI components
│       ├── async-upload/
│       ├── component-demo/
│       ├── conversations/
│       ├── dock/
│       ├── expand-select/
│       ├── fieldset/
│       ├── float-date-picker/
│       ├── float-input/
│       ├── float-input-number/
│       ├── float-select/
│       ├── float-time-picker/
│       ├── org-chart/
│       ├── ripple-button/
│       ├── segmented/
│       └── speed-dial/
├── composables/         # Composable functions
│   ├── directives/     # Custom directives
│   ├── useMenuOpts.ts  # Menu generation logic
│   └── useNaiveSize.ts # Size utilities for Naive UI
├── layouts/            # Layout components
├── pages/              # Page components
│   ├── components/     # Component demo pages
│   ├── system/         # System pages
│   └── index.vue       # Home page
├── plugins/            # Vue plugins
│   ├── index.ts        # Plugin registration
│   ├── locale.ts       # i18n plugin
│   └── naiveDiscrete.ts # Naive UI discrete APIs
├── router/             # Vue Router configuration
│   ├── guards/         # Route guards
│   │   ├── index.ts
│   │   ├── loadingGuard.ts
│   │   └── tabGuard.ts
│   ├── index.ts
│   └── routes.ts       # Route definitions
├── stores/             # Pinia stores
│   ├── asyncUpload.ts
│   ├── global.ts
│   ├── index.ts
│   ├── locale.ts
│   ├── tab.ts
│   └── theme.ts
├── styles/             # Global styles
│   ├── index.css
│   └── variables.css
├── types/              # TypeScript types
├── utils/              # Utility functions
├── App.vue
├── main.ts
└── auto-imports.d.ts   # Auto-imported declarations
```

## Development

### Setup

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev

# Build for production
pnpm build

# Preview production build
pnpm preview
```

### Tools and Libraries

- **Vue 3** - Progressive JavaScript framework
- **Vite** - Next generation frontend tooling
- **TypeScript** - Typed JavaScript
- **Vue Router** - Official router for Vue.js
- **Pinia** - Vue store with persistent state
- **Vue I18n** - Internationalization plugin
- **Naive UI** - Vue 3 component library
- **UnoCSS** - Instant on-demand atomic CSS engine
- **VueUse** - Collection of essential Vue Composition API utilities
- **Motion-V** - Animation library for Vue
- **ECharts** - Visualization library for charts
- **Highlight.js** - Syntax highlighting library

### Code Quality

- **ESLint** - Code linting with [@antfu/eslint-config](https://github.com/antfu/eslint-config)
- **Auto Imports** - Unplugin-auto-import for automatic API imports
- **Component Auto Registration** - Unplugin-vue-components for automatic component imports

## Key Features

### Automatic Imports

The project uses `unplugin-auto-import` to automatically import:
- Vue APIs (ref, computed, watch, etc.)
- VueUse composables
- Pinia utilities
- Vue Router APIs
- Naive UI discrete APIs (useDialog, useMessage, useNotification, useLoadingBar)
- All files from `src/composables`, `src/plugins`, `src/router`, `src/stores`, `src/utils`

### Component Auto Registration

Components are automatically registered using `unplugin-vue-components` with:
- Naive UI resolver for on-demand component imports
- Support for `.vue` and `.tsx` files

### State Management

Pinia stores with persistence:
- **theme**: Theme settings (dark mode, primary color)
- **locale**: Current language preference
- **tab**: Tab management state
- **global**: Global application state

### Routing Features

- Manual route configuration with metadata
- Automatic menu generation from routes
- Route guards for loading and tab management
- Keep-alive routing for component caching
- Authentication hooks (requiresAuth)
- Menu grouping and dividers

### Styling

- **UnoCSS** with preset-wind3 and preset-icons
- **Icon Collections**: flag, line-md, mdi, icon-park-outline, lucide
- **Custom CSS Variables**: Theme colors, surface backgrounds, mask effects
- **Shortcuts**: flex-center, absolute-y-center, absolute-x-center, etc.
- **Dark Mode Support**: View transition API for smooth theme switching

## Browser Support

Modern browsers with support for:
- CSS Grid
- CSS Custom Properties
- View Transition API (optional, for theme switching)

## License

MIT
