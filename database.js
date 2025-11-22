const sqlite3 = require('sqlite3').verbose();
const path = require('path');

class Database {
  constructor() {
    this.db = null;
  }

  initialize() {
    return new Promise((resolve, reject) => {
      this.db = new sqlite3.Database(path.join(__dirname, 'searchconsole.db'), (err) => {
        if (err) {
          reject(err);
          return;
        }

        this.createTables()
          .then(resolve)
          .catch(reject);
      });
    });
  }

  createTables() {
    return new Promise((resolve, reject) => {
      const createSearchDataTable = `
        CREATE TABLE IF NOT EXISTS search_data (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          site_url TEXT NOT NULL,
          date TEXT NOT NULL,
          query TEXT,
          clicks INTEGER DEFAULT 0,
          impressions INTEGER DEFAULT 0,
          ctr REAL DEFAULT 0,
          position REAL DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `;

      const createIndexes = `
        CREATE INDEX IF NOT EXISTS idx_site_url ON search_data(site_url);
        CREATE INDEX IF NOT EXISTS idx_date ON search_data(date);
        CREATE INDEX IF NOT EXISTS idx_site_date ON search_data(site_url, date);
      `;

      this.db.exec(createSearchDataTable + createIndexes, (err) => {
        if (err) {
          reject(err);
        } else {
          console.log('Database tables created successfully');
          resolve();
        }
      });
    });
  }

  storeSearchData(siteUrl, rows) {
    return new Promise((resolve, reject) => {
      if (!rows || rows.length === 0) {
        resolve();
        return;
      }

      const stmt = this.db.prepare(`
        INSERT INTO search_data (site_url, date, query, clicks, impressions, ctr, position)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      let completed = 0;
      let hasError = false;

      rows.forEach((row) => {
        const keys = row.keys || [];
        const date = keys[0] || null;
        const query = keys[1] || null;

        stmt.run(
          siteUrl,
          date,
          query,
          row.clicks || 0,
          row.impressions || 0,
          row.ctr || 0,
          row.position || 0,
          (err) => {
            if (err && !hasError) {
              hasError = true;
              reject(err);
            }

            completed++;
            if (completed === rows.length) {
              stmt.finalize();
              if (!hasError) {
                resolve();
              }
            }
          }
        );
      });
    });
  }

  getSearchDataHistory(siteUrl, limit = 1000) {
    return new Promise((resolve, reject) => {
      const query = `
        SELECT
          date,
          query,
          clicks,
          impressions,
          ctr,
          position,
          created_at
        FROM search_data
        WHERE site_url = ?
        ORDER BY date DESC, clicks DESC
        LIMIT ?
      `;

      this.db.all(query, [siteUrl, limit], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  getTopQueries(siteUrl, limit = 10) {
    return new Promise((resolve, reject) => {
      const query = `
        SELECT
          query,
          SUM(clicks) as total_clicks,
          SUM(impressions) as total_impressions,
          AVG(ctr) as avg_ctr,
          AVG(position) as avg_position
        FROM search_data
        WHERE site_url = ?
        GROUP BY query
        ORDER BY total_clicks DESC
        LIMIT ?
      `;

      this.db.all(query, [siteUrl, limit], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  close() {
    return new Promise((resolve, reject) => {
      this.db.close((err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }
}

module.exports = Database;
