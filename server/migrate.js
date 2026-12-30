const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
const { getDbConfig } = require('./dbConfig');

async function migrate() {
    const connection = await mysql.createConnection(getDbConfig({ multipleStatements: true }));

    try {
        const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
        console.log('Running migration...');
        await connection.query(schema);
        console.log('Migration completed successfully.');
    } catch (error) {
        console.error('Migration failed:', error);
    } finally {
        await connection.end();
    }
}

migrate().catch(err => {
    console.error('Unhandled error during migration:', err);
    process.exit(1);
});
