# CivicSense - AI-Powered Civic Issue Reporter

A futuristic web application for reporting civic issues (potholes, garbage, streetlights, etc.) with AI-powered detection and classification.

## Tech Stack

- **Frontend**: Vite + React 18 + TypeScript
- **Styling**: Plain CSS Modules (no Tailwind)
- **Routing**: React Router v6
- **State Management**: React Context
- **HTTP Client**: Fetch API
- **Design**: Futuristic/Cyberpunk dark UI with glassmorphism

## Project Structure

```
src/
├── api/
│   ├── auth.ts          # Authentication endpoints
│   ├── issues.ts        # Issue reporting & retrieval endpoints
│   └── profiles.ts      # User profile management endpoints
├── components/
│   ├── Layout/
│   │   ├── Sidebar.tsx  # Navigation sidebar
│   │   └── TopBar.tsx   # Top navigation bar
│   └── UI/
│       ├── GlassCard.tsx        # Glassmorphic card component
│       ├── Badges.tsx           # Status & category badges
│       ├── ConfidenceBar.tsx    # Confidence visualization
│       ├── Toast.tsx            # Notification component
│       ├── Modal.tsx            # Modal overlay
│       ├── Icons.tsx            # SVG icons
│       └── [*.module.css]       # Component styles
├── context/
│   └── AuthContext.tsx  # Authentication state & hooks
├── pages/
│   ├── AuthPage.tsx     # Sign in/Sign up
│   ├── DashboardPage.tsx # User dashboard
│   ├── ReportPage.tsx   # Main issue reporting
│   ├── IssuesPage.tsx   # Issues explorer
│   ├── AdminPage.tsx    # Admin panel
│   └── [*.module.css]   # Page styles
├── styles/
│   └── globals.css      # Global styles, animations, CSS variables
├── App.tsx              # Main app component with routing
└── main.tsx             # Entry point
```

## Getting Started

### Prerequisites

- Node.js 16+ (pnpm recommended)
- Flask backend running on `http://localhost:5015`

### Installation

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

The app will open at `http://localhost:5173`

## Environment Configuration

The backend API base URL is set to `http://localhost:5015`. Update `src/api/*.ts` if your backend is on a different URL.

## Features

### Authentication (`/auth`)
- Sign in and sign up forms
- JWT token-based authentication
- Persistent session with localStorage

### Dashboard (`/dashboard`)
- User statistics (total, resolved, pending, rejected issues)
- Recent issue list
- Quick navigation to other features

### Issue Reporting (`/report`)
- Drag-and-drop image upload
- AI-powered issue detection
- Confidence visualization with circular progress
- Pipeline log exploration
- Issue submission with location coordinates

### Issues Explorer (`/issues`)
- Filter by status and category
- Grid/card view of all issues
- Issue detail modal with:
  - Full images
  - Status timeline
  - Admin status update (admin only)

### Admin Panel (`/admin`)
- **Overview**: Statistics dashboard and category breakdown
- **Issues**: Table view with admin controls
- **Users**: User management and role promotion/demotion

## Design System

### Color Palette
- **Primary Background**: `#060B14`
- **Accent Purple**: `#6366F1`
- **Accent Cyan**: `#06B6D4`
- **Success Green**: `#22C55E`
- **Warning Amber**: `#F59E0B`
- **Error Red**: `#EF4444`

### Typography
- **Headings**: Space Grotesk (600, 700 weights)
- **Body**: Inter (400, 500, 600, 700 weights)

### Key Effects
- **Glassmorphism**: Cards with blur and transparency
- **Glow**: Subtle box-shadows on interactive elements
- **Animations**: CSS-based (scanLine, fadeSlideUp, shimmer, pulseGlow)
- **Grid Background**: Subtle pattern in content areas

## API Integration

All API calls go to the Flask backend at `http://localhost:5015`. Key endpoints:

### Auth
- `POST /db/auth/signin` - Sign in
- `POST /db/auth/signup` - Create account

### Issues
- `POST /predict` - AI issue detection
- `POST /report` - Submit issue report
- `GET /db/issues` - Fetch issues list
- `GET /db/dashboard/{user_id}` - User dashboard data
- `PATCH /db/issues/{id}/status` - Update issue status (admin)

### Profiles
- `GET /db/profiles` - Fetch all users (admin)
- `POST /db/admins/promote` - Promote user (admin)
- `POST /db/admins/demote` - Demote admin (admin)

## Mobile Responsive

- **Desktop (>1024px)**: Full sidebar navigation
- **Tablet (640-1024px)**: Collapsed sidebar
- **Mobile (<640px)**: Bottom navigation bar

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)

## Performance Considerations

- CSS animations run at 60fps with hardware acceleration
- Lazy loading of images in issue cards
- Minimal JavaScript bundle size
- No external UI framework dependencies

## Future Enhancements

- Real-time issue updates with WebSockets
- Map integration for location visualization
- User issue history and statistics
- Email notifications
- Dark/Light mode toggle

## License

MIT
