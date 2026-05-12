# CivicSense Quick Start Guide

## ✨ What You've Got

A complete **Vite + React + TypeScript** frontend for CivicSense - a futuristic AI-powered civic issue reporting application with:

- 🎨 **Futuristic UI** with glassmorphism, glowing effects, and dark cyberpunk aesthetic
- 🔐 **Authentication** system with sign-up and sign-in
- 📋 **Dashboard** with issue statistics and quick overview
- 🚨 **Issue Reporting** with AI detection, image upload, and location tagging
- 📊 **Issues Explorer** with filtering and detail view
- ⚙️ **Admin Panel** for system monitoring and user management

## 🚀 Getting Started

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Start the Development Server

```bash
pnpm dev
```

The app will automatically open at `http://localhost:5173`

### 3. Connect to Your Backend

The app is configured to connect to Flask backend at `http://localhost:5015`. Make sure your Flask API is running with these endpoints:

**Authentication:**
- `POST /db/auth/signin` - User login
- `POST /db/auth/signup` - User registration

**Issues:**
- `POST /predict` - AI issue detection (multipart: image, location, lat, lon)
- `POST /report` - Submit issue report
- `GET /db/issues` - Get issues list
- `GET /db/dashboard/{user_id}` - User dashboard data
- `GET /db/status-history/{issue_id}` - Issue status timeline
- `PATCH /db/issues/{id}/status` - Update issue status (admin)

**Profiles:**
- `GET /db/profiles` - Get all users (admin)
- `POST /db/admins/promote` - Promote to admin
- `POST /db/admins/demote` - Remove admin role

## 📁 Project Structure

```
src/
├── api/                     # API service layer
├── components/
│   ├── Layout/             # Sidebar and TopBar
│   └── UI/                 # Reusable components (cards, badges, etc.)
├── context/                # React Context for auth state
├── pages/                  # Page components (Auth, Dashboard, etc.)
├── styles/                 # Global CSS and animations
├── App.tsx                 # Main app with routing
└── main.tsx                # Entry point
```

## 🎯 Key Routes

| Route | Purpose | Protected |
|-------|---------|-----------|
| `/auth` | Sign in / Sign up | No |
| `/dashboard` | User dashboard & stats | Yes |
| `/report` | Report new issue with AI detection | Yes |
| `/issues` | Explore all issues | Yes |
| `/admin` | Admin panel (admin only) | Yes |

## 🎨 Design System

### Colors
- **Primary**: `#6366F1` (Purple)
- **Accent**: `#06B6D4` (Cyan)
- **Success**: `#22C55E` (Green)
- **Warning**: `#F59E0B` (Amber)
- **Error**: `#EF4444` (Red)
- **Background**: `#060B14` (Deep Dark)

### Fonts
- **Headings**: Space Grotesk
- **Body**: Inter

## 💡 Testing Locally

1. **Create a test account** at `/auth` with sign-up
2. **Navigate to dashboard** to see statistics
3. **Create a report**:
   - Upload an image
   - Click "Detect Issue" (requires AI backend)
   - Fill in location and coordinates
   - Submit report
4. **View all issues** in the issues explorer
5. **Admin features** (if promoted):
   - Access admin panel at `/admin`
   - View statistics and charts
   - Manage user roles

## 🔧 Customization

### Change Backend URL
Edit the `API_BASE` constant in `src/api/*.ts` files:
```typescript
const API_BASE = 'http://your-backend-url:port';
```

### Modify Colors
Update CSS variables in `src/styles/globals.css`:
```css
:root {
  --accent-purple: #your-color;
  --accent-cyan: #your-color;
  /* etc. */
}
```

### Add New Pages
1. Create `src/pages/YourPage.tsx`
2. Create `src/pages/YourPage.module.css`
3. Import and add route in `src/App.tsx`

## 📦 Building for Production

```bash
pnpm build
pnpm preview
```

Creates optimized bundle in `dist/` directory.

## 🐛 Troubleshooting

### "Cannot reach backend"
- Ensure Flask server is running on `http://localhost:5015`
- Check CORS settings in Flask backend
- Verify network connectivity

### "Unauthorized" errors
- Make sure you're signed in
- Check if token is stored in localStorage
- Try clearing browser cache

### Styles not loading
- CSS Modules are scoped, not global
- Check `.module.css` file names match imports
- Ensure no CSS framework conflicts

## 📝 Next Steps

1. **Set up your Flask backend** to handle all API endpoints
2. **Configure database** for user and issue storage
3. **Implement AI detection** in the `/predict` endpoint
4. **Set up authentication tokens** (JWT recommended)
5. **Deploy** to your hosting platform

## 🎓 Component Documentation

### GlassCard
Glassmorphic card with hover effects:
```tsx
<GlassCard className="custom-class">Content</GlassCard>
```

### StatusBadge & CategoryBadge
Color-coded badges for issues:
```tsx
<StatusBadge status="Resolved" />
<CategoryBadge category="Pothole" />
```

### ConfidenceBar & CircularProgress
Visualize AI confidence:
```tsx
<ConfidenceBar confidence={0.87} />
<CircularProgress confidence={0.87} size={120} />
```

### Modal
Full-screen overlay modal:
```tsx
<Modal isOpen={true} onClose={() => {}} title="Modal Title">
  Content goes here
</Modal>
```

## 💬 Support

For issues or questions:
1. Check the README.md for detailed documentation
2. Review component implementations in `src/components/`
3. Examine page examples in `src/pages/`

Happy building! 🚀
