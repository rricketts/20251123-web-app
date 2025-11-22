# Google Search Console Tracker

A web application for integrating with Google Search Console to track and visualize your website's search performance data over time.

## Features

- 🔐 OAuth2 authentication with Google
- 📊 View search performance metrics (clicks, impressions, CTR, position)
- 🔍 Track top performing search queries
- 💾 Store historical data for trend analysis
- 📈 Monitor multiple websites from one dashboard
- 📉 View detailed query-level performance data

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Google Cloud Project with Search Console API enabled
- Google OAuth 2.0 credentials

## Google Cloud Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google Search Console API:
   - Go to "APIs & Services" > "Library"
   - Search for "Google Search Console API"
   - Click "Enable"
4. Create OAuth 2.0 credentials:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth client ID"
   - Choose "Web application"
   - Add authorized redirect URI: `http://localhost:3000/oauth2callback`
   - Copy your Client ID and Client Secret

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd 20251123-web-app
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
   - The `.env` file is already configured with your credentials
   - If needed, update `REDIRECT_URI` if using a different port or domain
   - Update `SESSION_SECRET` for production use

4. Start the application:
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

5. Open your browser and navigate to:
```
http://localhost:3000
```

## Usage

### First Time Setup

1. Click "Connect with Google" on the home page
2. Authorize the application to access your Search Console data
3. You'll be redirected to the dashboard

### Dashboard

- View all websites registered in your Search Console account
- Click on any website to view its search performance data

### Site Details

- View metrics for the last 7 days
- See total clicks, impressions, average CTR, and average position
- Browse top search queries with detailed performance metrics
- Data is automatically saved to the database for historical tracking

### Historical Data

- Click "History" to view all previously stored data
- Track how your search performance changes over time
- Data is timestamped to track when it was recorded

## Project Structure

```
.
├── server.js           # Main Express application
├── database.js         # SQLite database management
├── package.json        # Dependencies and scripts
├── .env               # Environment variables (not committed)
├── .gitignore         # Git ignore rules
├── public/
│   └── css/
│       └── style.css  # Application styles
└── views/
    ├── index.ejs      # Home page
    ├── dashboard.ejs  # Sites dashboard
    ├── site-details.ejs # Individual site data
    └── history.ejs    # Historical data view
```

## Database Schema

The application uses SQLite to store search console data:

### search_data table
- `id` - Primary key
- `site_url` - Website URL
- `date` - Search data date
- `query` - Search query
- `clicks` - Number of clicks
- `impressions` - Number of impressions
- `ctr` - Click-through rate
- `position` - Average position in search results
- `created_at` - Timestamp when data was stored

## API Endpoints

- `GET /` - Home page
- `GET /auth` - Initiate Google OAuth flow
- `GET /oauth2callback` - OAuth callback handler
- `GET /dashboard` - List all sites
- `GET /site/:siteUrl` - View site details and fetch latest data
- `GET /history/:siteUrl` - View historical data for a site
- `GET /logout` - Logout and clear session

## Security Notes

- The `.env` file contains sensitive credentials and is excluded from git
- Session secrets should be changed in production
- Use HTTPS in production environments
- Update cookie settings for secure cookies when using HTTPS

## Technologies Used

- **Backend**: Node.js, Express
- **Authentication**: Google OAuth 2.0
- **API**: Google Search Console API
- **Database**: SQLite3
- **Templating**: EJS
- **Session Management**: express-session

## Troubleshooting

### "Error getting tokens: invalid_grant"
- Make sure the redirect URI in Google Cloud Console matches exactly: `http://localhost:3000/oauth2callback`

### "Failed to fetch sites"
- Ensure the Google Search Console API is enabled in your Google Cloud project
- Verify you have sites registered in Google Search Console

### No data showing
- Check that your site has search data in Google Search Console
- Data is only available for the last 16 months in Search Console
- Try refreshing the page to fetch new data

## License

MIT
