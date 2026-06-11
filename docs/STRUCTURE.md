# Project Structure

This document describes the clean, organized structure of the Wheels of Fortune game project.

## Directory Structure

```
wheels-of-fortune-game-main/
├── database/                    # Database schema files
│   ├── create_cars_table.sql
│   └── create_daily_selection_table.sql
│
├── datasets/                    # CSV data files
│   ├── cars.csv
│   └── cars2.csv
│
├── docs/                        # Documentation
│   ├── STRUCTURE.md            # This file
│   └── update_orbitron.txt     # Development notes
│
├── scripts/                     # Build and utility scripts
│   ├── generate-sfx.cjs
│   ├── generate-sfx.js
│   └── setDailyCar.js          # Daily car selection script
│
├── src/                         # Source code
│   ├── app/                    # App entry point
│   │   ├── App.tsx            # Main app component with routing
│   │   └── main.tsx           # React entry point
│   │
│   ├── components/             # React components
│   │   ├── game/              # Game-specific components
│   │   │   ├── GameBoard.tsx
│   │   │   ├── GuessForm.tsx
│   │   │   ├── GuessHistory.tsx
│   │   │   └── WinScreen.tsx
│   │   │
│   │   ├── layout/             # Layout components
│   │   │   ├── ErrorBoundary.tsx
│   │   │   ├── LandingPage.tsx
│   │   │   └── LoadingSpinner.tsx
│   │   │
│   │   ├── logo/               # Logo-related components
│   │   │   ├── AnimatedTitle.tsx
│   │   │   ├── CartextoLogoPreview.tsx
│   │   │   └── UnifiedLogo.tsx
│   │   │
│   │   └── ui/                 # UI primitives (shadcn components)
│   │       ├── button.tsx
│   │       ├── card.tsx
│   │       ├── dialog.tsx
│   │       └── ... (other UI components)
│   │
│   ├── data/                   # Static data and constants
│   │   └── cartextoLogo.ts
│   │
│   ├── hooks/                  # Custom React hooks
│   │   ├── use-mobile.tsx
│   │   ├── use-toast.ts
│   │   └── useSound.ts
│   │
│   ├── lib/                    # Utility functions
│   │   └── utils.ts
│   │
│   ├── pages/                  # Page components (routes)
│   │   ├── Index.tsx          # Home page
│   │   ├── CircuitTest.tsx
│   │   ├── LogoEditor.tsx
│   │   ├── LogoObject.tsx
│   │   └── NotFound.tsx
│   │
│   ├── services/               # External service integrations
│   │   └── supabase/
│   │       ├── client.ts      # Supabase client configuration
│   │       └── types.ts       # Supabase type definitions
│   │
│   ├── styles/                 # Global styles
│   │   ├── App.css
│   │   └── index.css          # Main stylesheet with Tailwind
│   │
│   ├── types/                  # TypeScript type definitions
│   │   └── car.ts
│   │
│   └── vite-env.d.ts          # Vite environment types
│
├── public/                     # Static public assets
│   ├── favicon.ico
│   ├── fonts/
│   ├── index.html
│   ├── manifest.json
│   └── service-worker.js
│
├── supabase/                   # Supabase configuration
│   └── config.toml
│
├── dist/                       # Build output (generated)
│
├── node_modules/               # Dependencies (generated)
│
├── package.json                # Project dependencies and scripts
├── vite.config.ts              # Vite configuration
├── tailwind.config.ts          # Tailwind CSS configuration
├── tsconfig.json               # TypeScript configuration
└── README.md                   # Project readme
```

## Organization Principles

### 1. **Feature-Based Component Organization**
Components are organized by feature/domain:
- `components/game/` - All game-related components
- `components/logo/` - Logo and branding components
- `components/layout/` - Layout and structural components
- `components/ui/` - Reusable UI primitives

### 2. **Clear Separation of Concerns**
- **Pages** (`src/pages/`) - Route-level components
- **Components** (`src/components/`) - Reusable UI components
- **Services** (`src/services/`) - External API integrations
- **Hooks** (`src/hooks/`) - Custom React hooks
- **Types** (`src/types/`) - TypeScript definitions
- **Data** (`src/data/`) - Static data and constants
- **Styles** (`src/styles/`) - Global stylesheets

### 3. **Root Directory Cleanup**
- **Database files** → `database/`
- **Scripts** → `scripts/`
- **Documentation** → `docs/`
- **Config files** stay in root (standard practice)

## Import Path Conventions

All imports use the `@/` alias which points to `src/`:

```typescript
// Components
import GameBoard from "@/components/game/GameBoard";
import AnimatedTitle from "@/components/logo/AnimatedTitle";
import LoadingSpinner from "@/components/layout/LoadingSpinner";

// Services
import { supabase } from "@/services/supabase/client";

// Hooks
import { useToast } from "@/hooks/use-toast";

// Types
import type { CarData } from "@/types/car";

// Styles
import "@/styles/index.css";
```

## Benefits of This Structure

1. **Easy Navigation** - Find files quickly by feature/type
2. **Scalability** - Easy to add new features without clutter
3. **Maintainability** - Clear separation makes updates easier
4. **Team Collaboration** - Consistent structure helps team members
5. **IDE Support** - Better autocomplete and file discovery

## Adding New Features

When adding new features:

1. **New Page**: Add to `src/pages/`
2. **New Component**: Add to appropriate `src/components/{feature}/` folder
3. **New Service**: Add to `src/services/`
4. **New Hook**: Add to `src/hooks/`
5. **New Type**: Add to `src/types/`
6. **New Style**: Add to `src/styles/` or component-specific CSS

## Notes

- The `dist/` folder is generated during build and should not be committed
- The `node_modules/` folder is generated by npm/yarn and should not be committed
- UI components in `components/ui/` are from shadcn/ui and follow their conventions
- Database scripts in `database/` are for initial setup and migrations



