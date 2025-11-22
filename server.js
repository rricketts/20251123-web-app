require('dotenv').config();
const express = require('express');
const session = require('express-session');
const { google } = require('googleapis');
const Database = require('./database');
const path = require('path');

const app = express();
const db = new Database();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false } // Set to true if using HTTPS
}));

// OAuth2 Client Setup
const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.REDIRECT_URI
);

// Scopes for Google Search Console
const SCOPES = [
  'https://www.googleapis.com/auth/webmasters.readonly',
  'https://www.googleapis.com/auth/webmasters'
];

// Middleware to check authentication
function isAuthenticated(req, res, next) {
  if (req.session.tokens) {
    oauth2Client.setCredentials(req.session.tokens);
    next();
  } else {
    res.redirect('/');
  }
}

// Routes
app.get('/', (req, res) => {
  res.render('index', { authenticated: !!req.session.tokens });
});

app.get('/auth', (req, res) => {
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent'
  });
  res.redirect(authUrl);
});

app.get('/oauth2callback', async (req, res) => {
  const { code } = req.query;

  try {
    const { tokens } = await oauth2Client.getToken(code);
    req.session.tokens = tokens;
    oauth2Client.setCredentials(tokens);
    res.redirect('/dashboard');
  } catch (error) {
    console.error('Error getting tokens:', error);
    res.redirect('/?error=auth_failed');
  }
});

app.get('/dashboard', isAuthenticated, async (req, res) => {
  try {
    const searchconsole = google.searchconsole({ version: 'v1', auth: oauth2Client });
    const sitesResponse = await searchconsole.sites.list();
    const sites = sitesResponse.data.siteEntry || [];

    res.render('dashboard', { sites });
  } catch (error) {
    console.error('Error fetching sites:', error);
    res.render('dashboard', { sites: [], error: 'Failed to fetch sites' });
  }
});

app.get('/site/:siteUrl', isAuthenticated, async (req, res) => {
  const siteUrl = decodeURIComponent(req.params.siteUrl);

  try {
    const searchconsole = google.searchconsole({ version: 'v1', auth: oauth2Client });

    // Get data for the last 7 days
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);

    const response = await searchconsole.searchanalytics.query({
      siteUrl: siteUrl,
      requestBody: {
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
        dimensions: ['date', 'query'],
        rowLimit: 100
      }
    });

    const rows = response.data.rows || [];

    // Store data in database
    await db.storeSearchData(siteUrl, rows);

    res.render('site-details', {
      siteUrl,
      data: rows,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0]
    });
  } catch (error) {
    console.error('Error fetching site data:', error);
    res.render('site-details', {
      siteUrl,
      data: [],
      error: 'Failed to fetch data',
      startDate: null,
      endDate: null
    });
  }
});

app.get('/history/:siteUrl', isAuthenticated, async (req, res) => {
  const siteUrl = decodeURIComponent(req.params.siteUrl);

  try {
    const history = await db.getSearchDataHistory(siteUrl);
    res.render('history', { siteUrl, history });
  } catch (error) {
    console.error('Error fetching history:', error);
    res.render('history', { siteUrl, history: [], error: 'Failed to fetch history' });
  }
});

app.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

// Initialize database and start server
db.initialize().then(() => {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}).catch(error => {
  console.error('Failed to initialize database:', error);
  process.exit(1);
});
