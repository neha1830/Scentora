# Scentora Frontend - Project Structure

Modular structure for easy navigation and maintenance.

```
Frontend/
├── public/                 # Static assets
│   └── hero-video.mp4      # Add your hero animated video here
├── src/
│   ├── app/                # App-level (optional)
│   ├── components/         # Reusable UI components
│   │   ├── layout/         # Header, Footer, MainLayout
│   │   └── home/           # Home page sections
│   ├── config/             # App configuration
│   │   └── constants.ts
│   ├── data/               # Mock data / fixtures
│   │   └── mockData.ts
│   ├── pages/              # Page components
│   │   └── HomePage.tsx
│   ├── routes/             # Route configuration
│   │   └── index.tsx
│   ├── services/           # API services
│   │   └── api.ts
│   ├── types/              # TypeScript types
│   │   └── index.ts
│   ├── utils/              # Utility functions
│   │   └── helpers.ts
│   ├── index.css           # Global styles
│   └── main.tsx
├── package.json
├── vite.config.ts
└── tsconfig.json
```

## Adding Your Hero Video

Place your animated video file at `public/hero-video.mp4` to display it in the hero section.
